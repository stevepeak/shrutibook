import type { ReactElement } from 'react'

type ChoiceProps<T extends string> = {
  readonly name: string
  readonly value: T | null
  readonly options: readonly { value: T; label: string }[]
  readonly onChange: (value: T) => void
  /** Shown greyed out after the options, marked "coming soon". */
  readonly comingSoon?: readonly string[]
}

/** A required pick-one, as a row of pill-shaped radio buttons. */
export function Choice<T extends string>({
  name,
  value,
  options,
  onChange,
  comingSoon = [],
}: ChoiceProps<T>): ReactElement {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <label
          key={option.value}
          className="cursor-pointer rounded-md border border-input bg-card px-3 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-foreground"
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            required
            className="sr-only"
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
      {comingSoon.map((label) => (
        <span
          key={label}
          aria-disabled="true"
          className="cursor-not-allowed rounded-md border border-dashed border-input px-3 py-2 text-sm text-muted-foreground"
        >
          {label} <span className="text-xs">· coming soon</span>
        </span>
      ))}
    </div>
  )
}
