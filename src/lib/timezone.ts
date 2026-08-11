import { DateTime } from 'luxon'

export function householdNow(timezone: string): DateTime {
  return DateTime.now().setZone(timezone)
}

/** Today's date in the household's timezone, as 'YYYY-MM-DD'. Used for
 * pet_task_logs.household_date so daily resets follow the household's
 * timezone, not the browser's or the server's (PRD section 13). */
export function householdDateString(timezone: string, at?: DateTime): string {
  return (at ?? householdNow(timezone)).toISODate()!
}

export function formatCompactTime(iso: string, timezone: string): string {
  return DateTime.fromISO(iso, { zone: 'utc' }).setZone(timezone).toFormat('h:mm a')
}

/** Start of the Sunday-Saturday week containing `date` -- Luxon's own
 * `startOf('week')` follows the ISO week (Monday-start), which doesn't
 * match the Sunday-first labeling used elsewhere in this app (e.g.
 * DateNav's "Sunday, August 9, 2026"). */
export function startOfWeek(date: DateTime): DateTime {
  const local = date.startOf('day')
  return local.minus({ days: local.weekday % 7 })
}
