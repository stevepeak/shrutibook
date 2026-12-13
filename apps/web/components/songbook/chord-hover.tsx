'use client'

import {
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'

import { chordTones, type PianoVoicings } from '@/lib/songbook/piano'

import { ChordHowTo } from './chord-how-to'

/** How long the pointer rests on a chord before it opens, so sweeping
 * across the sheet doesn't flash popovers. */
const OPEN_DELAY_MS = 120
const GAP = 6
const MARGIN = 8

interface ChordHoverProps {
  /** The chord as it sounds. */
  name: string
  /** The guitar shape shown is for this capo; 0 for none. */
  capo: number
  voicings?: PianoVoicings
  className?: string
  children: ReactNode
}

/** A chord name that shows how to play it — guitar shape and piano keys —
 * while the mouse is over it, or on a tap. */
export function ChordHover({
  name,
  capo,
  voicings,
  className = '',
  children,
}: ChordHoverProps): ReactElement {
  const anchorRef = useRef<HTMLSpanElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [position, setPosition] = useState<CSSProperties | null>(null)

  const open = () => {
    const rect = anchorRef.current?.getBoundingClientRect()
    if (!rect) return
    // Below the chord, or above it when it's low on the screen.
    const isAbove = rect.bottom > window.innerHeight * 0.6
    const center = rect.left + rect.width / 2
    setPosition(
      isAbove
        ? { bottom: window.innerHeight - rect.top + GAP, left: center }
        : { top: rect.bottom + GAP, left: center },
    )
  }
  const close = () => {
    clearTimeout(timerRef.current)
    setPosition(null)
  }

  const isOpen = position !== null
  useEffect(() => {
    if (!isOpen) return
    // Keep it on screen: centred on the chord, clamped to the edges.
    const popover = popoverRef.current
    if (popover) {
      const width = popover.offsetWidth
      const left = Number(popover.dataset.center)
      const clamped = Math.min(
        Math.max(left - width / 2, MARGIN),
        window.innerWidth - width - MARGIN,
      )
      popover.style.left = `${clamped}px`
      popover.style.visibility = 'visible'
    }
    const dismiss = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return
      if (
        e.type === 'pointerdown' &&
        e.target instanceof Node &&
        anchorRef.current?.contains(e.target)
      ) {
        return
      }
      close()
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', dismiss)
    window.addEventListener('scroll', dismiss, { capture: true })
    window.addEventListener('resize', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', dismiss)
      window.removeEventListener('scroll', dismiss, true)
      window.removeEventListener('resize', dismiss)
    }
  }, [isOpen])
  useEffect(() => () => clearTimeout(timerRef.current), [])

  if (!chordTones(name)) return <span className={className}>{children}</span>

  return (
    <span
      ref={anchorRef}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return
        clearTimeout(timerRef.current)
        timerRef.current = setTimeout(open, OPEN_DELAY_MS)
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') close()
      }}
      // A tap toggles it; the mouse has hover.
      onPointerUp={(e) => {
        if (e.pointerType !== 'mouse') (isOpen ? close : open)()
      }}
      className={`cursor-help rounded-sm hover:bg-chord/10 ${className}`}
    >
      {children}
      {position
        ? createPortal(
            <div
              ref={popoverRef}
              role="tooltip"
              data-center={position.left}
              style={{ ...position, left: 0, visibility: 'hidden' }}
              className="pointer-events-none fixed z-50 rounded-lg border bg-popover px-3 py-2 font-sans whitespace-normal text-popover-foreground shadow-md"
            >
              <ChordHowTo name={name} capo={capo} voicings={voicings} />
            </div>,
            document.body,
          )
        : null}
    </span>
  )
}
