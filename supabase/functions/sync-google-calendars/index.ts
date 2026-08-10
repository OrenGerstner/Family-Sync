// Pulls events from each enabled Google calendar into events_cache (PRD
// section 11, read sync). Intended to run on a schedule (every 10-15 min)
// and via the Admin "Sync Now" button.
//
// Like create-google-calendar-event, this safely no-ops per-calendar when
// Google credentials aren't configured, recording the reason so Admin's
// sync log can surface it (PRD section 24: "missing calendar mapping" /
// "expired Google token" style errors).

import { createClient } from 'jsr:@supabase/supabase-js@2'
import { DateTime } from 'npm:luxon@3.5.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const admin = createClient(supabaseUrl, serviceRoleKey)

    let householdId: string | null = null
    if (req.method === 'POST') {
      const body = await req.json().catch(() => ({}))
      householdId = body.household_id ?? null
    }

    let calendarsQuery = admin.from('calendars').select('*').eq('is_enabled', true).eq('can_read', true)
    if (householdId) calendarsQuery = calendarsQuery.eq('household_id', householdId)
    const { data: calendars, error: calendarsError } = await calendarsQuery
    if (calendarsError) return json({ error: calendarsError.message }, 500)

    // All-day Google events arrive as a bare date ("2026-08-11") with no
    // time or zone attached -- it needs the household's own timezone to
    // resolve to the correct UTC instant for local midnight. Without this,
    // parsing the date string as UTC shifts every all-day event several
    // hours into the previous local day.
    const householdIdsForTz = [...new Set((calendars ?? []).map((c) => c.household_id))]
    const { data: householdsForTz } =
      householdIdsForTz.length > 0
        ? await admin.from('households').select('id, timezone').in('id', householdIdsForTz)
        : { data: [] as { id: string; timezone: string }[] }
    const timezoneByHouseholdId = new Map((householdsForTz ?? []).map((h) => [h.id, h.timezone]))

    const clientId = Deno.env.get('GOOGLE_CLIENT_ID')
    const clientSecret = Deno.env.get('GOOGLE_CLIENT_SECRET')
    const refreshToken = Deno.env.get('GOOGLE_REFRESH_TOKEN')

    if (!clientId || !clientSecret || !refreshToken) {
      return json({
        status: 'skipped',
        reason: 'Google Calendar is not connected yet. Configure it in Admin > Google Calendar Connection.',
        calendars_considered: calendars?.length ?? 0
      })
    }

    const accessToken = await getGoogleAccessToken(clientId, clientSecret, refreshToken)
    const results: Array<{ calendar_id: string; status: string; error?: string }> = []

    for (const calendar of calendars ?? []) {
      if (!calendar.google_calendar_id) {
        results.push({ calendar_id: calendar.id, status: 'skipped', error: 'No google_calendar_id mapped' })
        continue
      }
      try {
        const householdTimezone = timezoneByHouseholdId.get(calendar.household_id) ?? 'America/Chicago'
        const events = await listGoogleEvents(accessToken, calendar.google_calendar_id)
        for (const event of events) {
          if (event.status === 'cancelled') {
            await admin
              .from('events_cache')
              .update({ status: 'cancelled' })
              .eq('household_id', calendar.household_id)
              .eq('calendar_id', calendar.id)
              .eq('google_event_id', event.id)
            continue
          }
          const isAllDay = !event.start?.dateTime
          const start = event.start?.dateTime ?? event.start?.date
          const end = event.end?.dateTime ?? event.end?.date
          if (!start || !end) continue

          const startIso = isAllDay
            ? DateTime.fromISO(start, { zone: householdTimezone }).startOf('day').toUTC().toISO()
            : new Date(start).toISOString()
          const endIso = isAllDay
            ? DateTime.fromISO(end, { zone: householdTimezone }).startOf('day').toUTC().toISO()
            : new Date(end).toISOString()

          await admin.from('events_cache').upsert(
            {
              household_id: calendar.household_id,
              profile_id: calendar.profile_id,
              calendar_id: calendar.id,
              google_event_id: event.id,
              title: event.summary ?? '(untitled)',
              description: event.description ?? null,
              location: event.location ?? null,
              start_time: startIso,
              end_time: endIso,
              timezone: event.start?.timeZone ?? householdTimezone,
              is_all_day: isAllDay,
              status: 'confirmed',
              source_updated_at: event.updated ? new Date(event.updated).toISOString() : new Date().toISOString()
            },
            { onConflict: 'household_id,calendar_id,google_event_id' }
          )
        }
        results.push({ calendar_id: calendar.id, status: 'synced' })
      } catch (err) {
        results.push({ calendar_id: calendar.id, status: 'failed', error: err instanceof Error ? err.message : 'Unknown error' })
      }
    }

    const householdIds = [...new Set((calendars ?? []).map((c) => c.household_id))]
    if (householdIds.length > 0) {
      await admin.from('households').update({ last_synced_at: new Date().toISOString() }).in('id', householdIds)
    }

    return json({ status: 'completed', results, synced_at: new Date().toISOString() })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unknown error' }, 500)
  }
})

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

// deno-lint-ignore no-explicit-any
async function listGoogleEvents(accessToken: string, googleCalendarId: string): Promise<any[]> {
  const timeMin = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const timeMax = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()
  const url = new URL(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(googleCalendarId)}/events`)
  url.searchParams.set('timeMin', timeMin)
  url.searchParams.set('timeMax', timeMax)
  url.searchParams.set('singleEvents', 'true')
  url.searchParams.set('showDeleted', 'true')

  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } })
  if (!res.ok) throw new Error(`Google Calendar API error: ${await res.text()}`)
  const data = await res.json()
  return data.items ?? []
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}
