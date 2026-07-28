import { supabase } from '@/lib/supabase'

/**
 * The five offline-queueable actions required by PRD section 17. Each
 * executor is the single source of truth for how that mutation actually
 * hits Supabase -- called directly when online, and again (unmodified) by
 * the queue replay logic after reconnecting. Row ids are generated
 * client-side for insert-type mutations so a retried replay after a
 * partial failure doesn't create a duplicate row (the second insert just
 * fails on the primary key and is treated as already-applied).
 */
export type OfflineMutationType =
  | 'add_grocery_item'
  | 'toggle_grocery_purchased'
  | 'log_pet_task'
  | 'create_project_task'
  | 'create_app_event'

export interface AddGroceryItemPayload {
  id: string
  householdId: string
  itemName: string
  addedByProfileId: string
}

export interface ToggleGroceryPurchasedPayload {
  id: string
  purchased: boolean
  profileId: string
}

export interface LogPetTaskPayload {
  householdId: string
  petTaskId: string
  performedByProfileId: string
  householdDate: string
}

export interface CreateProjectTaskPayload {
  id: string
  householdId: string
  projectId: string
  title: string
  createdByProfileId: string
}

export interface CreateAppEventPayload {
  id: string
  householdId: string
  title: string
  activityType: string
  assignedProfileIds: string[]
  targetCalendarId: string | null
  startIso: string
  endIso: string
  timezone: string
  createdByProfileId: string
  source: string
}

export interface OfflineMutation {
  id: string
  type: OfflineMutationType
  payload: unknown
  createdAt: string
}

export interface ExecutorResult {
  ok: boolean
  /** Set when the mutation was rejected for a business reason (not a
   * network failure) that the user should see, e.g. "already logged by
   * someone else" -- PRD section 17's example. */
  conflictMessage?: string
}

function isDuplicateKeyError(error: { code?: string } | null): boolean {
  return error?.code === '23505'
}

// Deliberately not typed as Record<OfflineMutationType, (payload: never) => ...>
// -- that would force every executor's parameter to widen to `never` at call
// sites that use a concrete payload type. Each function below keeps its own
// specific payload type; queue.ts's generic replay loop casts explicitly
// when looking one up by dynamic key.
export const executors = {
  add_grocery_item: async (payload: AddGroceryItemPayload) => {
    const { error } = await supabase.from('grocery_items').insert({
      id: payload.id,
      household_id: payload.householdId,
      item_name: payload.itemName,
      added_by_profile_id: payload.addedByProfileId,
      status: 'open'
    })
    if (error && !isDuplicateKeyError(error)) throw error
    return { ok: true }
  },

  toggle_grocery_purchased: async (payload: ToggleGroceryPurchasedPayload) => {
    const { error } = await supabase
      .from('grocery_items')
      .update(
        payload.purchased
          ? { status: 'purchased', checked_by_profile_id: payload.profileId, checked_at: new Date().toISOString() }
          : { status: 'open', checked_by_profile_id: null, checked_at: null }
      )
      .eq('id', payload.id)
    if (error) throw error
    return { ok: true }
  },

  log_pet_task: async (payload: LogPetTaskPayload) => {
    const { error } = await supabase.from('pet_task_logs').insert({
      household_id: payload.householdId,
      pet_task_id: payload.petTaskId,
      performed_by_profile_id: payload.performedByProfileId,
      household_date: payload.householdDate
    })
    if (error) {
      if (isDuplicateKeyError(error)) {
        const { data: existing } = await supabase
          .from('pet_task_logs')
          .select('performed_by_profile_id, performed_at')
          .eq('pet_task_id', payload.petTaskId)
          .eq('household_date', payload.householdDate)
          .is('undone_at', null)
          .maybeSingle()
        return {
          ok: false,
          conflictMessage: existing
            ? `This task was already logged by someone else at ${new Date(existing.performed_at).toLocaleTimeString()}.`
            : 'This task was already logged by someone else.'
        }
      }
      throw error
    }
    return { ok: true }
  },

  create_project_task: async (payload: CreateProjectTaskPayload) => {
    const { error } = await supabase.from('project_tasks').insert({
      id: payload.id,
      household_id: payload.householdId,
      project_id: payload.projectId,
      title: payload.title,
      created_by_profile_id: payload.createdByProfileId
    })
    if (error && !isDuplicateKeyError(error)) throw error
    return { ok: true }
  },

  create_app_event: async (payload: CreateAppEventPayload) => {
    const { error } = await supabase.from('app_events').insert({
      id: payload.id,
      household_id: payload.householdId,
      title: payload.title,
      activity_type: payload.activityType,
      assigned_profile_ids: payload.assignedProfileIds,
      target_calendar_id: payload.targetCalendarId,
      start_time: payload.startIso,
      end_time: payload.endIso,
      timezone: payload.timezone,
      created_by_profile_id: payload.createdByProfileId,
      source: payload.source,
      sync_status: payload.targetCalendarId ? 'pending' : 'draft'
    })
    if (error && !isDuplicateKeyError(error)) throw error

    // Every activity is meant to sync (no "app only" events), so push it to
    // Google as soon as this replay succeeds, same as the online path does.
    if (payload.targetCalendarId) {
      const { error: fnError } = await supabase.functions.invoke('create-google-calendar-event', {
        body: { app_event_id: payload.id }
      })
      if (fnError) console.warn('create-google-calendar-event invoke error (offline replay)', fnError)
    }
    return { ok: true }
  }
}
