'use client'

import { type PointerEvent, useRef, useState } from 'react'

type Drag = { readonly id: string; readonly from: number; readonly to: number }

type UseDragReorderResult<T> = {
  /** The items in the order to show: the dragged one sits where it'd drop. */
  readonly items: readonly T[]
  /** The id being dragged, or null. */
  readonly draggingId: string | null
  /** Register a row so its position counts while dragging. */
  readonly rowRef: (id: string) => (el: HTMLElement | null) => void
  /** Spread on the drag handle. */
  readonly onHandlePointerDown: (args: {
    id: string
    index: number
  }) => (event: PointerEvent<HTMLElement>) => void
}

/** Moves the item at `from` to `to`. */
export function reorder<T>(args: {
  items: readonly T[]
  from: number
  to: number
}): T[] {
  const next = [...args.items]
  const [moved] = next.splice(args.from, 1)
  next.splice(args.to, 0, moved)
  return next
}

/**
 * Drag a handle to reorder a vertical list — mouse, pen or touch. The list
 * shows where the item will land as it moves; `onMove` runs once, on drop.
 */
export function useDragReorder<T>(args: {
  items: readonly T[]
  idOf: (item: T) => string
  onMove: (args: { from: number; to: number }) => void
}): UseDragReorderResult<T> {
  const { items, idOf, onMove } = args
  const [drag, setDrag] = useState<Drag | null>(null)
  const rowsRef = useRef(new Map<string, HTMLElement>())

  const rowRef = (id: string) => (el: HTMLElement | null) => {
    if (el) rowsRef.current.set(id, el)
    else rowsRef.current.delete(id)
  }

  const onHandlePointerDown = ({
    id,
    index,
  }: {
    id: string
    index: number
  }) => {
    return (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return
      event.preventDefault()
      let to = index
      setDrag({ id, from: index, to })

      // On window rather than pointer capture: the row moves in the DOM as
      // the list reorders, which can drop a capture.
      const onPointerMove = (e: globalThis.PointerEvent) => {
        // Where it lands: past every other row whose middle is above the pointer.
        let next = 0
        for (const [rowId, el] of rowsRef.current) {
          if (rowId === id) continue
          const rect = el.getBoundingClientRect()
          if (e.clientY > rect.top + rect.height / 2) next++
        }
        if (next !== to) {
          to = next
          setDrag({ id, from: index, to })
        }
      }
      const finish = () => {
        window.removeEventListener('pointermove', onPointerMove)
        window.removeEventListener('pointerup', finish)
        window.removeEventListener('pointercancel', finish)
        setDrag(null)
        if (to !== index) onMove({ from: index, to })
      }
      window.addEventListener('pointermove', onPointerMove)
      window.addEventListener('pointerup', finish)
      window.addEventListener('pointercancel', finish)
    }
  }

  // Ignore a stale drag if the list changed underneath it.
  const isLive =
    drag !== null &&
    items[drag.from] !== undefined &&
    idOf(items[drag.from]) === drag.id

  return {
    items: isLive ? reorder({ items, from: drag.from, to: drag.to }) : items,
    draggingId: isLive ? drag.id : null,
    rowRef,
    onHandlePointerDown,
  }
}
