// Creates a Google Calendar event for an app_events row (PRD section 11).
//
// Syncs up to two independent calendar slots on the row: the primary
// (target_calendar_id / google_event_id / sync_status) and, when present,
// the secondary (secondary_calendar_id / secondary_google_event_id /
// secondary_sync_status) -- pet activities need both, since Luna's own
// calendar and the accompanying human's calendar both need the event, and
// a failure on one side shouldn't block the other.
//
// Google Calendar credentials (GOOGLE_CLIENT_ID/SECRET/REFRESH_TOKEN) are not
// configured yet for this household -- see PRD section 22. Until they are
// set as Edge Function secrets, this function safely no-ops: it marks the
// app_event as failed with a clear, human-readable message and leaves the
// event visible in the app (per PRD section 24's error-handling example).

import { createClient } from 'jsr:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Missing Authorization header' }, 401)

    const { app_event_id } = await req.json()
    if (!app_event_id) return json({ error: 'app_event_id is required' }, 400)

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } }
    })
    const { data: userData, error: userError } = await callerClient.auth.getUser()
    if (userError || !userData.user) return json({ error: 'Invalid or expired session' }, 401)

    const admin = createClient(supabaseUrl, serviceRoleKey)

    const { data: appEvent, error: appEventError } = await admin
      .from('app_events')
      .select('*')
      .eq('id', app_event_id)
      .single()
    if (appEventError || !appEvent) return json({ error: 'Activity not found' }, 404)

    const { count: membershipCount } = await admin
      .from('user_profiles')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userData.user.id)
      .eq('household_id', appEvent.household_id)
    if (!membershipCount) return json({ error: 'Not authorized for this household' }, 403)

    const primary = await syncSlot(admin, appEvent, 'primary')
    const secondary = appEvent.secondary_calendar_id ? await syncSlot(admin, appEvent, 'secondary') : null

    return json({ primary, secondary })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unknown error' }, 500)
  }
})

interface AppEventRow {
  id: string
  household_id: string
  target_calendar_id: string | null
  secondary_calendar_id: string | null
  title: string
  description: string | null
  location: string | null
  start_time: string
  end_time: string
  timezone: string
}

// deno-lint-ignore no-explicit-any
async function syncSlot(admin: any, appEvent: AppEventRow, slot: 'primary' | 'secondary') {
  const calendarIdField = slot === 'primary' ? 'target_calendar_id' : 'secondary_calendar_id'
  const googleEventIdField = slot === 'primary' ? 'google_event_id' : 'secondary_google_event_id'
  const syncStatusField = slot === 'primary' ? 'sync_status' : 'secondary_sync_status'
  const lastErrorField = slot === 'primary' ? 'last_sync_error' : 'secondary_last_sync_error'

  const calendarId = appEvent[calendarIdField as keyof AppEventRow] as string | null
  if (!calendarId) {
    if (slot === 'primary') {
      await markFailed(admin, appEvent.id, syncStatusField, lastErrorField, 'This profile does not have a calendar mapped yet.')
      return { status: 'failed', error: 'This profile does not have a calendar mapped yet.' }
    }
    return { status: 'skipped' }
  }

  const { data: calendar } = await admin.from('calendars').select('*').eq('id', calendarId).single()
  if (!calendar?.google_calendar_id) {
    const message = 'This profile does not have a calendar mapped yet.'
    await markFailed(admin, appEvent.id, syncStatusField, lastErrorField, message)
    return { status: 'failed', error: message }
  }

  const clientId = Deno.env.get('GOOGLE_CLIENT_ID')
  const clientSecret = Deno.env.get('GOOGLE_CLIENT_SECRET')
  const refreshToken = Deno.env.get('GOOGLE_REFRESH_TOKEN')

  if (!clientId || !clientSecret || !refreshToken) {
    const message = 'Google Calendar is not connected yet. Configure it in Admin > Google Calendar Connection.'
    await markFailed(admin, appEvent.id, syncStatusField, lastErrorField, message)
    return { status: 'failed', error: message }
  }

  await admin.from('app_events').update({ [syncStatusField]: 'pending' }).eq('id', appEvent.id)

  // If this slot already has a Google event (e.g. re-invoked after an edit
  // that didn't change the calendar destination), patch it in place instead
  // of creating a duplicate.
  const existingGoogleEventId = appEvent[googleEventIdField as keyof AppEventRow] as string | null

  try {
    const accessToken = await getGoogleAccessToken(clientId, clientSecret, refreshToken)
    const googleEvent = existingGoogleEventId
      ? await patchGoogleEvent(accessToken, calendar.google_calendar_id, existingGoogleEventId, appEvent)
      : await createGoogleEvent(accessToken, calendar.google_calendar_id, appEvent)

    await admin
      .from('app_events')
      .update({ [syncStatusField]: 'synced', [googleEventIdField]: googleEvent.id, [lastErrorField]: null })
      .eq('id', appEvent.id)

    await admin.from('events_cache').upsert(
      {
        household_id: appEvent.household_id,
        profile_id: null,
        calendar_id: calendar.id,
        google_event_id: googleEvent.id,
        title: appEvent.title,
        description: appEvent.description,
        location: appEvent.location,
        start_time: appEvent.start_time,
        end_time: appEvent.end_time,
        timezone: appEvent.timezone,
        is_all_day: false,
        status: 'confirmed',
        source_updated_at: new Date().toISOString()
      },
      { onConflict: 'household_id,calendar_id,google_event_id' }
    )

    return { status: 'synced', google_event_id: googleEvent.id }
  } catch (err) {
    const message = 'Could not sync this activity to Google Calendar. It was saved in the app and can be retried.'
    await markFailed(admin, appEvent.id, syncStatusField, lastErrorField, message)
    console.error(`Google Calendar sync error (${slot})`, err)
    return { status: 'failed', error: message }
  }
}

// deno-lint-ignore no-explicit-any
async function markFailed(admin: any, appEventId: string, syncStatusField: string, lastErrorField: string, message: string) {
  await admin.from('app_events').update({ [syncStatusField]: 'failed', [lastErrorField]: message }).eq('id', appEventId)
}

async function getGoogleAccessToken(clientId: string, clientSecret: string, refreshToken: string): Promise<string> {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    })
  })
  if (!res.ok) throw new Error(`Failed to refresh Google access token: ${await res.text()}`)
  const data = await res.json()
  return data.access_token
}

async function createGoogleEvent(accessToken: string, googleCalendarId: string, appEvent: AppEventRow) {
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(googleCalendarId)}/events`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        summary: appEvent.title,
        description: appEvent.description ?? undefined,
        location: appEvent.location ?? undefined,
        start: { dateTime: appEvent.start_time, timeZone: appEvent.timezone },
        end: { dateTime: appEvent.end_time, timeZone: appEvent.timezone }
      })
    }
  )
  if (!res.ok) throw new Error(`Google Calendar API error: ${await res.text()}`)
  return res.json()
}

async function patchGoogleEvent(
  accessToken: string,
  googleCalendarId: string,
  googleEventId: string,
  appEvent: AppEventRow
) {
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(googleCalendarId)}/events/${encodeURIComponent(googleEventId)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        summary: appEvent.title,
        description: appEvent.description ?? undefined,
        location: appEvent.location ?? undefined,
        start: { dateTime: appEvent.start_time, timeZone: appEvent.timezone },
        end: { dateTime: appEvent.end_time, timeZone: appEvent.timezone }
      })
    }
  )
  if (!res.ok) throw new Error(`Google Calendar API error: ${await res.text()}`)
  return res.json()
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}
