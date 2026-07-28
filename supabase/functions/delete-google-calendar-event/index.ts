// Deletes a Google Calendar event, then removes the matching events_cache
// row (PRD section 11's deferred "delete-google-calendar-event").
//
// Two call shapes:
//  1. { app_event_id } -- full activity deletion. The frontend soft-deletes
//     the app_events row first (setting deleted_at) for instant UI
//     feedback; soft-delete doesn't clear google_event_id or
//     target_calendar_id, so this can still read what it needs afterward.
//     Both the primary and (if present) secondary calendar slots are
//     deleted independently -- pet activities have both.
//  2. { calendar_id, google_event_id } -- standalone "unlink" mode used when
//     editing an activity's calendar destination: removes only the OLD
//     Google event and its cache row, without touching any app_events row
//     (the caller is about to create a fresh event in the new calendar).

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

    const body = await req.json()
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } }
    })
    const { data: userData, error: userError } = await callerClient.auth.getUser()
    if (userError || !userData.user) return json({ error: 'Invalid or expired session' }, 401)

    const admin = createClient(supabaseUrl, serviceRoleKey)

    if (body.calendar_id && body.google_event_id) {
      return await unlinkGoogleEvent(admin, userData.user.id, body.calendar_id, body.google_event_id)
    }

    if (!body.app_event_id) return json({ error: 'app_event_id or {calendar_id, google_event_id} is required' }, 400)
    return await deleteAppEvent(admin, userData.user.id, body.app_event_id)
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unknown error' }, 500)
  }
})

// deno-lint-ignore no-explicit-any
async function unlinkGoogleEvent(admin: any, userId: string, calendarId: string, googleEventId: string) {
  const { data: calendar, error: calendarError } = await admin.from('calendars').select('*').eq('id', calendarId).single()
  if (calendarError || !calendar) return json({ error: 'Calendar not found' }, 404)

  const { count: membershipCount } = await admin
    .from('user_profiles')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('household_id', calendar.household_id)
  if (!membershipCount) return json({ error: 'Not authorized for this household' }, 403)

  if (!calendar.google_calendar_id) return json({ status: 'local_only' })

  const googleCreds = getGoogleCreds()
  if (!googleCreds) return json({ status: 'deleted_locally_only', error: 'Google Calendar is not connected.' })

  try {
    const accessToken = await getGoogleAccessToken(googleCreds)
    await deleteGoogleEvent(accessToken, calendar.google_calendar_id, googleEventId)
    await admin
      .from('events_cache')
      .delete()
      .eq('household_id', calendar.household_id)
      .eq('calendar_id', calendar.id)
      .eq('google_event_id', googleEventId)
    return json({ status: 'unlinked' })
  } catch (err) {
    console.error('Google Calendar unlink error', err)
    return json({ status: 'deleted_locally_only', error: 'Could not remove the old Google Calendar event.' })
  }
}

// deno-lint-ignore no-explicit-any
async function deleteAppEvent(admin: any, userId: string, appEventId: string) {
  const { data: appEvent, error: appEventError } = await admin.from('app_events').select('*').eq('id', appEventId).single()
  if (appEventError || !appEvent) return json({ error: 'Activity not found' }, 404)

  const { count: membershipCount } = await admin
    .from('user_profiles')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('household_id', appEvent.household_id)
  if (!membershipCount) return json({ error: 'Not authorized for this household' }, 403)

  // Always ensure the soft-delete happened, even if the frontend's own
  // optimistic delete failed for some reason.
  await admin.from('app_events').update({ deleted_at: appEvent.deleted_at ?? new Date().toISOString() }).eq('id', appEventId)

  const primary = await deleteSlot(admin, appEvent, appEvent.target_calendar_id, appEvent.google_event_id)
  const secondary = appEvent.secondary_calendar_id
    ? await deleteSlot(admin, appEvent, appEvent.secondary_calendar_id, appEvent.secondary_google_event_id)
    : null

  return json({ primary, secondary })
}

// deno-lint-ignore no-explicit-any
async function deleteSlot(admin: any, appEvent: { household_id: string }, calendarId: string | null, googleEventId: string | null) {
  if (!googleEventId || !calendarId) return { status: 'local_only' }

  const { data: calendar } = await admin.from('calendars').select('*').eq('id', calendarId).single()
  if (!calendar?.google_calendar_id) return { status: 'local_only' }

  const googleCreds = getGoogleCreds()
  if (!googleCreds) {
    return {
      status: 'deleted_locally_only',
      error: 'Google Calendar is not connected, so the Google event could not be removed automatically.'
    }
  }

  try {
    const accessToken = await getGoogleAccessToken(googleCreds)
    await deleteGoogleEvent(accessToken, calendar.google_calendar_id, googleEventId)
    await admin
      .from('events_cache')
      .delete()
      .eq('household_id', appEvent.household_id)
      .eq('calendar_id', calendar.id)
      .eq('google_event_id', googleEventId)
    return { status: 'deleted' }
  } catch (err) {
    console.error('Google Calendar delete error', err)
    return {
      status: 'deleted_locally_only',
      error: 'Removed from the app, but could not remove it from Google Calendar. It may need manual cleanup there.'
    }
  }
}

function getGoogleCreds(): { clientId: string; clientSecret: string; refreshToken: string } | null {
  const clientId = Deno.env.get('GOOGLE_CLIENT_ID')
  const clientSecret = Deno.env.get('GOOGLE_CLIENT_SECRET')
  const refreshToken = Deno.env.get('GOOGLE_REFRESH_TOKEN')
  if (!clientId || !clientSecret || !refreshToken) return null
  return { clientId, clientSecret, refreshToken }
}

async function getGoogleAccessToken(creds: { clientId: string; clientSecret: string; refreshToken: string }): Promise<string> {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      refresh_token: creds.refreshToken,
      grant_type: 'refresh_token'
    })
  })
  if (!res.ok) throw new Error(`Failed to refresh Google access token: ${await res.text()}`)
  const data = await res.json()
  return data.access_token
}

async function deleteGoogleEvent(accessToken: string, googleCalendarId: string, googleEventId: string) {
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(googleCalendarId)}/events/${encodeURIComponent(googleEventId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` }
    }
  )
  // Google returns 410 Gone if the event was already deleted on their side --
  // treat that as success rather than an error.
  if (!res.ok && res.status !== 410 && res.status !== 404) {
    throw new Error(`Google Calendar API error: ${await res.text()}`)
  }
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}
