import { useState } from 'react'
import { useHousehold } from '@/context/HouseholdContext'
import { supabase } from '@/lib/supabase'
import { hashPin } from '@/lib/pin'
import type { TablesUpdate } from '@/types/database'
import type { KioskWriteProtection } from '@/types/domain'

const OPTIONS: { value: KioskWriteProtection; label: string; description: string }[] = [
  { value: 'none', label: 'None', description: 'Anyone at the kiosk can add activities and write to Google Calendar freely.' },
  { value: 'household_pin', label: 'Household PIN', description: 'A shared household PIN is required for calendar writes and destructive edits.' },
  { value: 'admin_pin', label: 'Admin PIN', description: 'Only the admin PIN unlocks calendar writes and destructive edits.' }
]

export function KioskSettingsSection() {
  const { household, refresh } = useHousehold()
  const [protection, setProtection] = useState<KioskWriteProtection>(
    (household!.kiosk_write_protection as KioskWriteProtection) ?? 'none'
  )
  const [householdPin, setHouseholdPin] = useState('')
  const [adminPin, setAdminPin] = useState('')
  const [saved, setSaved] = useState(false)

  async function handleSave() {
    const patch: TablesUpdate<'households'> = { kiosk_write_protection: protection }
    if (householdPin.trim()) patch.kiosk_pin_hash = await hashPin(householdPin.trim())
    if (adminPin.trim()) patch.admin_pin_hash = await hashPin(adminPin.trim())

    const { error } = await supabase.from('households').update(patch).eq('id', household!.id)
    if (!error) {
      await refresh()
      setHouseholdPin('')
      setAdminPin('')
      setSaved(true)
      setTimeout(() => setSaved(false), 1500)
    }
  }

  return (
    <div>
      <h2 className="mb-1 text-base font-semibold">Kiosk settings</h2>
      <p className="mb-4 text-sm text-slate-500">
        This protects the shared kiosk device from accidental calendar writes or destructive edits -- it isn't
        about restricting any particular family member (PRD section 5/10 explicitly avoid kid-specific
        restrictions).
      </p>

      <div className="flex flex-col gap-2">
        {OPTIONS.map((opt) => (
          <label
            key={opt.value}
            className={`flex cursor-pointer flex-col rounded-lg border p-3 ${
              protection === opt.value ? 'border-sky-500 bg-sky-50' : 'border-slate-200'
            }`}
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              <input
                type="radio"
                name="protection"
                checked={protection === opt.value}
                onChange={() => setProtection(opt.value)}
              />
              {opt.label}
            </span>
            <span className="mt-0.5 text-xs text-slate-500">{opt.description}</span>
          </label>
        ))}
      </div>

      {protection !== 'none' && (
        <div className="mt-4 flex max-w-sm flex-col gap-3">
          {protection === 'household_pin' && (
            <label className="text-sm">
              <span className="mb-1 block text-slate-600">
                Household PIN {household!.kiosk_pin_hash ? '(set -- leave blank to keep)' : '(not set)'}
              </span>
              <input
                type="password"
                inputMode="numeric"
                value={householdPin}
                onChange={(e) => setHouseholdPin(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5"
              />
            </label>
          )}
          {protection === 'admin_pin' && (
            <label className="text-sm">
              <span className="mb-1 block text-slate-600">
                Admin PIN {household!.admin_pin_hash ? '(set -- leave blank to keep)' : '(not set)'}
              </span>
              <input
                type="password"
                inputMode="numeric"
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-2.5 py-1.5"
              />
            </label>
          )}
        </div>
      )}

      <button onClick={handleSave} className="mt-4 rounded-md bg-sky-600 px-3 py-1.5 text-sm font-medium text-white">
        {saved ? 'Saved ✓' : 'Save'}
      </button>
    </div>
  )
}
