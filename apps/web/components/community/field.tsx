import type { ReactElement, ReactNode } from 'react'

export const fieldLabelClass = 'text-sm font-medium text-foreground'
export const fieldHintClass = 'text-xs text-muted-foreground'

type FieldProps = {
  readonly label: string
  readonly hint?: string
  readonly children: ReactNode
}

/** A labelled form control with an optional hint below it. */
export function Field({ label, hint, children }: FieldProps): ReactElement {
  return (
    <label className="flex flex-col gap-1.5">
      <span className={fieldLabelClass}>{label}</span>
      {children}
      {hint ? <span className={fieldHintClass}>{hint}</span> : null}
    </label>
  )
}
