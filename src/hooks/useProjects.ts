import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useRealtimeTable } from '@/hooks/useRealtimeTable'
import { useOfflineQueue } from '@/context/OfflineQueueContext'
import { executors } from '@/offline/executors'
import type { TablesUpdate } from '@/types/database'
import type { CalendarVisibility, Project, ProjectTask, ProjectTaskStatus } from '@/types/domain'

export function useProjects(householdId: string | null | undefined) {
  const queryKey = ['projects', householdId]
  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('household_id', householdId!)
        .neq('status', 'archived')
        .order('created_at', { ascending: false })
      if (error) throw error
      return data as Project[]
    },
    enabled: !!householdId
  })
  useRealtimeTable('projects', householdId, queryKey)
  return { projects: query.data ?? [], isLoading: query.isLoading }
}

export function useProjectTasks(householdId: string | null | undefined) {
  const queryKey = ['project_tasks', householdId]
  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('project_tasks')
        .select('*')
        .eq('household_id', householdId!)
        .is('deleted_at', null)
        .order('created_at', { ascending: true })
      if (error) throw error
      return data as ProjectTask[]
    },
    enabled: !!householdId
  })
  useRealtimeTable('project_tasks', householdId, queryKey)
  return { tasks: query.data ?? [], isLoading: query.isLoading }
}

export function useCreateProject(householdId: string | null | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      name,
      description,
      ownerProfileId,
      createdByProfileId,
      targetDate
    }: {
      name: string
      description?: string
      ownerProfileId?: string
      createdByProfileId: string
      targetDate?: string
    }) => {
      const { error } = await supabase.from('projects').insert({
        household_id: householdId!,
        name,
        description: description || null,
        owner_profile_id: ownerProfileId || null,
        target_date: targetDate || null,
        created_by_profile_id: createdByProfileId
      })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects', householdId] })
  })
}

export function useCreateProjectTask(householdId: string | null | undefined) {
  const queryClient = useQueryClient()
  const { runOrQueue } = useOfflineQueue()

  return useMutation({
    mutationFn: async ({
      projectId,
      title,
      createdByProfileId
    }: {
      projectId: string
      title: string
      createdByProfileId: string
    }) => {
      const id = crypto.randomUUID()
      const payload = { id, householdId: householdId!, projectId, title, createdByProfileId }
      await runOrQueue('create_project_task', payload, () => executors.create_project_task(payload).then(() => {}))
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project_tasks', householdId] })
  })
}

export function useUpdateProjectTaskStatus(householdId: string | null | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      taskId,
      status,
      completedByProfileId
    }: {
      taskId: string
      status: ProjectTaskStatus
      completedByProfileId?: string
    }) => {
      const patch: TablesUpdate<'project_tasks'> = { status }
      if (status === 'done') {
        patch.completed_at = new Date().toISOString()
        patch.completed_by_profile_id = completedByProfileId ?? null
      }
      const { error } = await supabase.from('project_tasks').update(patch).eq('id', taskId)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['project_tasks', householdId] })
  })
}

export function useScheduleProjectTask(householdId: string | null | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      taskId,
      scheduledStartIso,
      scheduledEndIso,
      timezone,
      calendarVisibility,
      targetCalendarId,
      title,
      assignedProfileId,
      createdByProfileId
    }: {
      taskId: string
      scheduledStartIso: string
      scheduledEndIso: string
      timezone: string
      calendarVisibility: CalendarVisibility
      targetCalendarId?: string | null
      title: string
      assignedProfileId?: string | null
      createdByProfileId: string
    }) => {
      let linkedAppEventId: string | null = null

      if (calendarVisibility === 'sync_to_google' && targetCalendarId) {
        const { data: appEvent, error: appEventError } = await supabase
          .from('app_events')
          .insert({
            household_id: householdId!,
            title,
            activity_type: 'project',
            assigned_profile_ids: assignedProfileId ? [assignedProfileId] : [],
            target_calendar_id: targetCalendarId,
            start_time: scheduledStartIso,
            end_time: scheduledEndIso,
            timezone,
            created_by_profile_id: createdByProfileId,
            source: 'project',
            sync_status: 'pending'
          })
          .select()
          .single()
        if (appEventError) throw appEventError
        linkedAppEventId = appEvent.id

        const { error: fnError } = await supabase.functions.invoke('create-google-calendar-event', {
          body: { app_event_id: appEvent.id }
        })
        if (fnError) console.warn('create-google-calendar-event invoke error', fnError)
      }

      const { error } = await supabase
        .from('project_tasks')
        .update({
          status: 'scheduled',
          scheduled_start: scheduledStartIso,
          scheduled_end: scheduledEndIso,
          calendar_visibility: calendarVisibility,
          target_calendar_id: targetCalendarId || null,
          linked_app_event_id: linkedAppEventId
        })
        .eq('id', taskId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project_tasks', householdId] })
      queryClient.invalidateQueries({ queryKey: ['app_events'] })
      queryClient.invalidateQueries({ queryKey: ['events_cache'] })
    }
  })
}
