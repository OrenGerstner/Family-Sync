/**
 * Lays out potentially-overlapping timed events within a single day-view
 * column: each event gets a top/height in pixels proportional to its actual
 * start/duration, and events that overlap in time split the column width
 * evenly between them (Google-Calendar-style side-by-side blocks) rather
 * than stacking as separate lines.
 */
export interface LayoutInput {
  id: string
  startMinutes: number
  endMinutes: number
}

export interface LayoutResult {
  id: string
  top: number
  height: number
  colIndex: number
  colCount: number
}

export function layoutDayEvents(
  events: LayoutInput[],
  timelineStartMinutes: number,
  pxPerMinute: number,
  minHeightPx: number
): LayoutResult[] {
  const sorted = [...events].sort((a, b) => a.startMinutes - b.startMinutes)

  // Split into clusters of mutually-reachable overlapping events.
  const clusters: LayoutInput[][] = []
  let current: LayoutInput[] = []
  let clusterMaxEnd = -Infinity
  for (const e of sorted) {
    if (current.length === 0 || e.startMinutes < clusterMaxEnd) {
      current.push(e)
      clusterMaxEnd = Math.max(clusterMaxEnd, e.endMinutes)
    } else {
      clusters.push(current)
      current = [e]
      clusterMaxEnd = e.endMinutes
    }
  }
  if (current.length > 0) clusters.push(current)

  const results: LayoutResult[] = []
  for (const cluster of clusters) {
    // Greedy column assignment: place each event in the first column whose
    // previous occupant already ended by this event's start.
    const columnEndTimes: number[] = []
    const withColumn = cluster.map((e) => {
      let colIndex = columnEndTimes.findIndex((endTime) => endTime <= e.startMinutes)
      if (colIndex === -1) {
        colIndex = columnEndTimes.length
        columnEndTimes.push(e.endMinutes)
      } else {
        columnEndTimes[colIndex] = e.endMinutes
      }
      return { ...e, colIndex }
    })
    const colCount = columnEndTimes.length

    for (const e of withColumn) {
      results.push({
        id: e.id,
        top: (e.startMinutes - timelineStartMinutes) * pxPerMinute,
        height: Math.max((e.endMinutes - e.startMinutes) * pxPerMinute, minHeightPx),
        colIndex: e.colIndex,
        colCount
      })
    }
  }

  return results
}
