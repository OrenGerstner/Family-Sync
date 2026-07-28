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
