import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TablesInsert, TablesUpdate } from '@/types/database'

export function useUpdateProfile(householdId: string | null | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: TablesUpdate<'profiles'> }) => {
      const { error } = await supabase.from('profiles').update(patch).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all_profiles', householdId] })
    }
  })
}

export function useCreateProfile(householdId: string | null | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: TablesInsert<'profiles'>) => {
      const { error } = await supabase.from('profiles').insert(input)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all_profiles', householdId] })
    }
  })
}

/**
 * A "school calendar" (or any other read-only reference calendar) is
 * represented as a profile + a paired calendar row, so it reuses the
 * existing per-profile column/toggle-pill rendering everywhere else in the
 * app. Unlike family members and pets, nothing else creates a calendar row
 * for a profile automatically, so this bundles both inserts together --
 * without a paired calendar row there'd be nowhere to paste the Google
 * Calendar ID in Admin > Calendars.
 */
export function useCreateSchoolCalendar(householdId: string | null | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ label, sortOrder }: { label: string; sortOrder: number }) => {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .insert({
          household_id: householdId!,
          display_name: label,
          profile_type: 'reference',
          avatar_fallback_type: 'emoji',
          avatar_emoji: '🏫',
          color: '#64748b',
          sort_order: sortOrder
        })
        .select()
        .single()
      if (profileError) throw profileError

      const { error: calendarError } = await supabase.from('calendars').insert({
        household_id: householdId!,
        profile_id: profile.id,
        display_name: label,
        calendar_type: 'individual',
        color: '#64748b',
        can_read: true,
        can_write: false,
        is_enabled: false
      })
      if (calendarError) throw calendarError

      return profile
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all_profiles', householdId] })
      queryClient.invalidateQueries({ queryKey: ['calendars', householdId] })
    }
  })
}

/**
 * Uploads an avatar image to Supabase Storage at
 * profile-avatars/{household_id}/{profile_id}.{ext} and updates the
 * profile's avatar_url + avatar_fallback_type accordingly (PRD section 2).
 *
 * Note: stores the file in its original format/extension rather than
 * transcoding to .webp client-side (PRD's suggested path uses .webp) --
 * doing real image transcoding would need an extra client-side image
 * library, which isn't essential for the fallback behavior to work.
 */
export function useUploadAvatar(householdId: string | null | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ profileId, file }: { profileId: string; file: File }) => {
      const ext = file.name.split('.').pop() || 'jpg'
      const path = `${householdId}/${profileId}.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('profile-avatars')
        .upload(path, file, { upsert: true, contentType: file.type })
      if (uploadError) throw uploadError

      const { data: publicUrlData } = supabase.storage.from('profile-avatars').getPublicUrl(path)
      const cacheBustedUrl = `${publicUrlData.publicUrl}?v=${Date.now()}`

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: cacheBustedUrl, avatar_fallback_type: 'image' })
        .eq('id', profileId)
      if (updateError) throw updateError
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all_profiles', householdId] })
    }
  })
}
