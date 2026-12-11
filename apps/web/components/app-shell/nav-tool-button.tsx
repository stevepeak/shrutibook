import type { LucideIcon } from 'lucide-react'

import { RailTooltip } from './rail-tooltip'

interface NavToolButtonProps {
  label: string
  icon: LucideIcon
  onClick: () => void
  /** Icon-only, with the label as a tooltip. */
  collapsed: boolean
}

/** A sidebar entry that opens a tool (a dialog) rather than a page; looks
 * like a nav link. */
export function NavToolButton({
  label,
  icon: Icon,
  onClick,
  collapsed,
}: NavToolButtonProps) {
  return (
    <RailTooltip label={label} enabled={collapsed}>
      <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 ${
          collapsed ? 'justify-center' : ''
        }`}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className={collapsed ? 'sr-only' : undefined}>{label}</span>
      </button>
    </RailTooltip>
  )
}
