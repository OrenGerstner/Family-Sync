import type { Tables } from '@/types/database'

export type Household = Tables<'households'>
export type Profile = Tables<'profiles'>
export type UserProfile = Tables<'user_profiles'>
export type Calendar = Tables<'calendars'>
export type EventCache = Tables<'events_cache'>
export type AppEvent = Tables<'app_events'>
export type PetTask = Tables<'pet_tasks'>
export type PetTaskLog = Tables<'pet_task_logs'>
export type GroceryItem = Tables<'grocery_items'>
export type Project = Tables<'projects'>
export type ProjectTask = Tables<'project_tasks'>
export type HiddenCalendarEvent = Tables<'hidden_calendar_events'>

export type ProfileType = 'family_member' | 'pet' | 'reference'
export type HiddenEventMatchType = 'event' | 'title'
export type AvatarFallbackType = 'image' | 'emoji' | 'initials'
export type CalendarType = 'family' | 'individual' | 'pet' | 'project'
export type ActivityType = 'family' | 'individual' | 'pet' | 'project'
export type SyncStatus = 'draft' | 'pending' | 'synced' | 'failed'
export type EventSource = 'kiosk' | 'mobile' | 'project' | 'admin'
export type HouseholdRole = 'admin' | 'family_member' | 'kiosk'
export type PetTaskType = 'medication' | 'food' | 'walk' | 'note' | 'other'
export type PetTaskFrequency = 'daily_once' | 'daily_multiple' | 'as_needed'
export type GroceryStatus = 'open' | 'purchased' | 'deleted'
export type ProjectStatus = 'active' | 'completed' | 'archived'
export type ProjectTaskStatus = 'todo' | 'scheduled' | 'in_progress' | 'done' | 'cancelled'
export type CalendarVisibility = 'none' | 'app_only' | 'sync_to_google'
export type KioskWriteProtection = 'none' | 'household_pin' | 'admin_pin'

export function isPetProfile(profile: Pick<Profile, 'profile_type'>): boolean {
  return profile.profile_type === 'pet'
}

/** A "reference" profile (e.g. a school calendar) is a read-only synced
 * feed wearing a profile so it reuses the existing per-profile column and
 * toggle-pill rendering -- it isn't a person or pet, so it must be excluded
 * from any "assign this to someone" picker or quick-add-on-tap flow. */
export function isReferenceProfile(profile: Pick<Profile, 'profile_type'>): boolean {
  return profile.profile_type === 'reference'
}
