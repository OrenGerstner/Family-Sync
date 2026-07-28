import { useState } from 'react'
import { DateTime } from 'luxon'
import { useHousehold } from '@/context/HouseholdContext'
import { supabase } from '@/lib/supabase'
import { useCalendars } from '@/hooks/useCalendars'
import {
  useProjects,
  useProjectTasks,
  useCreateProject,
  useCreateProjectTask,
  useUpdateProjectTaskStatus,
  useScheduleProjectTask
} from '@/hooks/useProjects'
import { KioskTextField } from '@/components/keyboard/KioskTextField'
import type { CalendarVisibility, Project, ProjectTask } from '@/types/domain'

export function ProjectsView({ isKiosk, currentProfileId }: { isKiosk: boolean; currentProfileId: string | null }) {
  const { household } = useHousehold()
  const { projects } = useProjects(household!.id)
  const { tasks } = useProjectTasks(household!.id)
  const createProject = useCreateProject(household!.id)

  const [newProjectName, setNewProjectName] = useState('')
  const [creating, setCreating] = useState(false)

  const textClass = isKiosk ? 'text-kiosk-base text-kiosk-text' : 'text-base text-slate-900'
  const mutedClass = isKiosk ? 'text-kiosk-textMuted' : 'text-slate-400'
  const cardClass = isKiosk ? 'border-kiosk-border bg-kiosk-surfaceAlt' : 'border-slate-200 bg-white'
  const inputClass = `flex-1 rounded-lg border px-3 py-2 text-sm ${cardClass}`

  async function handleCreateProject() {
    if (!newProjectName.trim() || !currentProfileId) return
    await createProject.mutateAsync({ name: newProjectName.trim(), createdByProfileId: currentProfileId })
    setNewProjectName('')
    setCreating(false)
  }

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-3">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              tasks={tasks.filter((t) => t.project_id === project.id)}
              isKiosk={isKiosk}
              currentProfileId={currentProfileId}
            />
          ))}
          {projects.length === 0 && <p className={`text-sm ${mutedClass}`}>No special projects yet.</p>}
        </div>
      </div>

      {creating ? (
        <div className="flex gap-2">
          {isKiosk ? (
            <KioskTextField value={newProjectName} onChange={setNewProjectName} placeholder="Project name" className={inputClass} />
          ) : (
            <input
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Project name"
              className={inputClass}
            />
          )}
          <button onClick={handleCreateProject} className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-medium text-white">
            Create
          </button>
          <button
            onClick={() => setCreating(false)}
            className={`rounded-lg border px-3 py-2 text-sm ${isKiosk ? 'border-kiosk-border' : 'border-slate-300'}`}
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          onClick={() => setCreating(true)}
          className={`rounded-lg py-2 text-sm font-medium ${textClass} ${cardClass} border`}
        >
          + New Project
        </button>
      )}
    </div>
  )
}

function ProjectCard({
  project,
  tasks,
  isKiosk,
  currentProfileId
}: {
  project: Project
  tasks: ProjectTask[]
  isKiosk: boolean
  currentProfileId: string | null
}) {
  const { household, profiles } = useHousehold()
  const createTask = useCreateProjectTask(household!.id)
  const updateStatus = useUpdateProjectTaskStatus(household!.id)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [schedulingTaskId, setSchedulingTaskId] = useState<string | null>(null)

  const cardClass = isKiosk ? 'border-kiosk-border bg-kiosk-surface' : 'border-slate-200 bg-white'
  const mutedClass = isKiosk ? 'text-kiosk-textMuted' : 'text-slate-400'
  const textClass = isKiosk ? 'text-kiosk-text' : 'text-slate-900'
  const doneCount = tasks.filter((t) => t.status === 'done').length

  async function addTask() {
    if (!newTaskTitle.trim() || !currentProfileId) return
    await createTask.mutateAsync({ projectId: project.id, title: newTaskTitle.trim(), createdByProfileId: currentProfileId })
    setNewTaskTitle('')
  }

  return (
    <div className={`rounded-xl border p-3 ${cardClass}`}>
      <div className="mb-2 flex items-center justify-between">
        <p className={`font-semibold ${textClass}`}>{project.name}</p>
        <span className={`text-xs ${mutedClass}`}>
          {doneCount}/{tasks.length} done
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        {tasks.map((task) => (
          <div key={task.id} className={`rounded-lg border p-2 ${isKiosk ? 'border-kiosk-border' : 'border-slate-100'}`}>
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  updateStatus.mutate({
                    taskId: task.id,
                    status: task.status === 'done' ? 'todo' : 'done',
                    completedByProfileId: currentProfileId ?? undefined
                  })
                }
                className={`h-5 w-5 shrink-0 rounded border-2 ${task.status === 'done' ? 'border-emerald-500 bg-emerald-500' : isKiosk ? 'border-kiosk-border' : 'border-slate-300'}`}
              />
              <div className="min-w-0 flex-1">
                <p className={`truncate text-sm ${task.status === 'done' ? 'line-through opacity-60' : ''} ${textClass}`}>
                  {task.title}
                </p>
                <p className={`text-xs ${mutedClass}`}>
                  {task.assigned_to_profile_id
                    ? profiles.find((p) => p.id === task.assigned_to_profile_id)?.display_name
                    : 'Unassigned'}
                  {task.scheduled_start && ` · ${DateTime.fromISO(task.scheduled_start).toFormat('ccc h:mm a')}`}
                  {task.due_date && !task.scheduled_start && ` · due ${task.due_date}`}
                </p>
              </div>
              <select
                value={task.assigned_to_profile_id ?? ''}
                onChange={(e) => {
                  void supabase
                    .from('project_tasks')
                    .update({ assigned_to_profile_id: e.target.value || null })
                    .eq('id', task.id)
                }}
                className={`shrink-0 rounded-md border px-1.5 py-1 text-xs ${isKiosk ? 'border-kiosk-border bg-kiosk-surfaceAlt text-kiosk-text' : 'border-slate-200'}`}
              >
                <option value="">Unassigned</option>
                {profiles
                  .filter((p) => p.profile_type === 'family_member')
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.display_name}
                    </option>
                  ))}
              </select>
              <button
                onClick={() => setSchedulingTaskId(schedulingTaskId === task.id ? null : task.id)}
                className={`shrink-0 rounded-md px-2 py-1 text-xs ${isKiosk ? 'bg-kiosk-surfaceAlt' : 'bg-slate-100'}`}
              >
                📅
              </button>
            </div>
            {schedulingTaskId === task.id && (
              <ScheduleTaskForm task={task} isKiosk={isKiosk} createdByProfileId={currentProfileId} onDone={() => setSchedulingTaskId(null)} />
            )}
          </div>
        ))}
      </div>

      <div className="mt-2 flex gap-2">
        {isKiosk ? (
          <KioskTextField
            value={newTaskTitle}
            onChange={setNewTaskTitle}
            placeholder="New task…"
            className={`flex-1 rounded-md border px-2 py-1.5 text-sm ${isKiosk ? 'border-kiosk-border bg-kiosk-surfaceAlt text-kiosk-text' : ''}`}
          />
        ) : (
          <input
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTask()}
            placeholder="New task…"
            className="flex-1 rounded-md border border-slate-200 px-2 py-1.5 text-sm"
          />
        )}
        <button onClick={addTask} className="rounded-md bg-sky-600 px-3 py-1.5 text-xs font-medium text-white">
          Add
        </button>
      </div>
    </div>
  )
}

function ScheduleTaskForm({
  task,
  isKiosk,
  createdByProfileId,
  onDone
}: {
  task: ProjectTask
  isKiosk: boolean
  createdByProfileId: string | null
  onDone: () => void
}) {
  const { household } = useHousehold()
  const { calendars } = useCalendars(household!.id)
  const scheduleTask = useScheduleProjectTask(household!.id)
  const timezone = household!.timezone

  const [date, setDate] = useState(() => DateTime.now().setZone(timezone).toISODate()!)
  const [startTime, setStartTime] = useState('10:00')
  const [endTime, setEndTime] = useState('11:00')
  const [visibility, setVisibility] = useState<CalendarVisibility>('app_only')
  const [calendarId, setCalendarId] = useState('')

  async function handleSchedule() {
    if (!createdByProfileId) return
    const startIso = DateTime.fromISO(`${date}T${startTime}`, { zone: timezone }).toUTC().toISO()!
    const endIso = DateTime.fromISO(`${date}T${endTime}`, { zone: timezone }).toUTC().toISO()!
    await scheduleTask.mutateAsync({
      taskId: task.id,
      scheduledStartIso: startIso,
      scheduledEndIso: endIso,
      timezone,
      calendarVisibility: visibility,
      targetCalendarId: visibility === 'sync_to_google' ? calendarId || null : null,
      title: task.title,
      assignedProfileId: task.assigned_to_profile_id,
      createdByProfileId
    })
    onDone()
  }

  const selectClass = `rounded-md border px-2 py-1 text-xs ${isKiosk ? 'border-kiosk-border bg-kiosk-surfaceAlt text-kiosk-text' : 'border-slate-200'}`

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-dashed border-slate-300/40 pt-2">
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={selectClass} />
      <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={selectClass} />
      <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={selectClass} />
      <select value={visibility} onChange={(e) => setVisibility(e.target.value as CalendarVisibility)} className={selectClass}>
        <option value="app_only">App only</option>
        <option value="sync_to_google">Sync to Google</option>
      </select>
      {visibility === 'sync_to_google' && (
        <select value={calendarId} onChange={(e) => setCalendarId(e.target.value)} className={selectClass}>
          <option value="">Choose calendar</option>
          {calendars.map((c) => (
            <option key={c.id} value={c.id}>
              {c.display_name}
            </option>
          ))}
        </select>
      )}
      <button onClick={handleSchedule} className="rounded-md bg-sky-600 px-2 py-1 text-xs font-medium text-white">
        Schedule
      </button>
    </div>
  )
}
