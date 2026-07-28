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
