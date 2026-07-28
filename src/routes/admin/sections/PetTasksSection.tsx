import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useHousehold } from '@/context/HouseholdContext'
import { supabase } from '@/lib/supabase'
import type { PetTask, PetTaskFrequency, PetTaskType } from '@/types/domain'

const TASK_TYPES: PetTaskType[] = ['medication', 'food', 'walk', 'note', 'other']
const FREQUENCIES: PetTaskFrequency[] = ['daily_once', 'daily_multiple', 'as_needed']

export function PetTasksSection() {
  const { household, profiles } = useHousehold()
  const queryClient = useQueryClient()
  const petProfile = profiles.find((p) => p.profile_type === 'pet')

  const { data: tasks = [] } = useQuery({
    queryKey: ['pet_tasks_admin', household!.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('pet_tasks').select('*').eq('household_id', household!.id).order('created_at')
      if (error) throw error
      return data as PetTask[]
    }
  })

  const [newName, setNewName] = useState('')
  const [newType, setNewType] = useState<PetTaskType>('other')
  const [newFrequency, setNewFrequency] = useState<PetTaskFrequency>('as_needed')

  async function invalidate() {
    await queryClient.invalidateQueries({ queryKey: ['pet_tasks_admin', household!.id] })
    await queryClient.invalidateQueries({ queryKey: ['pet_tasks', household!.id] })
  }

  async function addTask() {
    if (!newName.trim() || !petProfile) return
    await supabase.from('pet_tasks').insert({
      household_id: household!.id,
      pet_profile_id: petProfile.id,
      name: newName.trim(),
      task_type: newType,
      frequency: newFrequency
    })
    setNewName('')
    await invalidate()
  }

  async function toggleActive(task: PetTask) {
    await supabase.from('pet_tasks').update({ is_active: !task.is_active }).eq('id', task.id)
    await invalidate()
  }

  if (!petProfile) return <p className="text-sm text-slate-500">No pet profile configured yet.</p>

  return (
    <div>
      <h2 className="mb-1 text-base font-semibold">{petProfile.display_name}'s care tasks</h2>
      <p className="mb-4 text-sm text-slate-500">
        "daily_once" tasks (like the Daily Pill) can only be logged once per day, enforced by the database.
        "daily_multiple" allows several logs a day (e.g. walks). "as_needed" has no daily limit.
      </p>

      <div className="flex flex-col gap-2">
        {tasks.map((task) => (
          <div key={task.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-2.5">
            <div>
              <p className="text-sm font-medium">{task.name}</p>
              <p className="text-xs text-slate-400">
                {task.task_type} · {task.frequency}
              </p>
            </div>
            <label className="flex items-center gap-1.5 text-xs text-slate-500">
              <input type="checkbox" checked={task.is_active} onChange={() => toggleActive(task)} />
              Active
            </label>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-4">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Task name"
          className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
        />
        <select value={newType} onChange={(e) => setNewType(e.target.value as PetTaskType)} className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm">
          {TASK_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          value={newFrequency}
          onChange={(e) => setNewFrequency(e.target.value as PetTaskFrequency)}
          className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
        >
          {FREQUENCIES.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
        <button onClick={addTask} className="rounded-md bg-sky-600 px-3 py-1.5 text-sm font-medium text-white">
          + Add task
        </button>
      </div>
    </div>
  )
}
