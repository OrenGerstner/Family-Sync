import { useRef, useState } from 'react'
import { useHousehold } from '@/context/HouseholdContext'
import { useAllProfiles } from '@/hooks/useAllProfiles'
import { useCreateProfile, useCreateSchoolCalendar, useUpdateProfile, useUploadAvatar } from '@/hooks/useProfileMutations'
import { Avatar } from '@/components/Avatar'
import type { Profile } from '@/types/domain'

type AddingType = 'family_member' | 'pet' | 'school'

export function ProfilesSection() {
  const { household, refresh } = useHousehold()
  const { profiles } = useAllProfiles(household!.id)
  const createProfile = useCreateProfile(household!.id)
  const createSchoolCalendar = useCreateSchoolCalendar(household!.id)
  const [addingType, setAddingType] = useState<AddingType | null>(null)
  const [newName, setNewName] = useState('')

  async function handleAdd() {
    if (!newName.trim() || !addingType) return
    if (addingType === 'school') {
      await createSchoolCalendar.mutateAsync({ label: newName.trim(), sortOrder: profiles.length + 1 })
    } else {
      await createProfile.mutateAsync({
        household_id: household!.id,
        display_name: newName.trim(),
        profile_type: addingType,
        initials: newName.trim().slice(0, 2).toUpperCase(),
        color: '#38bdf8',
        sort_order: profiles.length + 1
      })
    }
    setNewName('')
    setAddingType(null)
    await refresh()
  }

  return (
    <div>
      <h2 className="mb-1 text-base font-semibold">Profiles</h2>
      <p className="mb-4 text-sm text-slate-500">
        Rename, recolor, or upload an avatar for anyone in the household. Names shown here are used everywhere in
        the app -- kiosk columns, Daily Pill strip, grocery attribution, all of it. A school calendar shows up the
        same way as a toggleable column/pill -- rename it here if the school changes, and paste its Google Calendar
        ID in Admin &gt; Calendars.
      </p>

      <div className="flex flex-col gap-3">
        {profiles.map((p) => (
          <ProfileRow key={p.id} profile={p} onChanged={refresh} />
        ))}
      </div>

      <div className="mt-4 border-t border-slate-200 pt-4">
        {addingType ? (
          <div className="flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={
                addingType === 'pet' ? 'Pet name' : addingType === 'school' ? 'Label, e.g. GPFAA' : 'Family member name'
              }
              className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
            />
            <button onClick={handleAdd} className="rounded-md bg-sky-600 px-3 py-1.5 text-sm font-medium text-white">
              Add
            </button>
            <button onClick={() => setAddingType(null)} className="rounded-md border border-slate-300 px-3 py-1.5 text-sm">
              Cancel
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => setAddingType('family_member')}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm"
            >
              + Add family member
            </button>
            <button onClick={() => setAddingType('pet')} className="rounded-md border border-slate-300 px-3 py-1.5 text-sm">
              + Add pet
            </button>
            <button onClick={() => setAddingType('school')} className="rounded-md border border-slate-300 px-3 py-1.5 text-sm">
              + Add school calendar
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function ProfileRow({ profile, onChanged }: { profile: Profile; onChanged: () => void }) {
  const { household } = useHousehold()
  const updateProfile = useUpdateProfile(household!.id)
  const uploadAvatar = useUploadAvatar(household!.id)
  const [name, setName] = useState(profile.display_name)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      await uploadAvatar.mutateAsync({ profileId: profile.id, file })
      onChanged()
    } finally {
      setUploading(false)
    }
  }

  async function saveName() {
    if (name.trim() && name.trim() !== profile.display_name) {
      await updateProfile.mutateAsync({ id: profile.id, patch: { display_name: name.trim() } })
      onChanged()
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-3">
      <button onClick={() => fileInputRef.current?.click()} className="relative shrink-0" title="Upload avatar">
        <Avatar profile={profile} size={44} />
        <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-sky-600 text-[10px] text-white">
          {uploading ? '…' : '✎'}
        </span>
      </button>
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />

      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={saveName}
        className="min-w-0 flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
      />

      <input
        type="color"
        value={profile.color}
        onChange={(e) => {
          updateProfile.mutate({ id: profile.id, patch: { color: e.target.value } })
          onChanged()
        }}
        className="h-9 w-9 shrink-0 rounded-md border border-slate-300"
      />

      <label className="flex shrink-0 items-center gap-1.5 text-xs text-slate-500">
        <input
          type="checkbox"
          checked={profile.is_active}
          onChange={(e) => {
            updateProfile.mutate({ id: profile.id, patch: { is_active: e.target.checked } })
            onChanged()
          }}
        />
        Active
      </label>

      {profile.profile_type === 'family_member' && (
        <label className="flex shrink-0 items-center gap-1.5 text-xs text-slate-500">
          <input
            type="checkbox"
            checked={profile.is_admin}
            onChange={(e) => {
              updateProfile.mutate({ id: profile.id, patch: { is_admin: e.target.checked } })
              onChanged()
            }}
          />
          Admin
        </label>
      )}
    </div>
  )
}
