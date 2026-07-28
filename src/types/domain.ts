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

export type ProfileType = 'family_member' | 'pet'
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
