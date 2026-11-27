import type { ReactNode } from "react"

import "./examples.css"

type ChoiceQuestion = {
  prompt: string
  options: readonly { id: string; label: string }[]
  hint?: string
}

type SingleChoiceProps = ChoiceQuestion & {
  name: string
  value: string
  onChange: (value: string) => void
}

type MultipleChoiceProps = ChoiceQuestion & {
  values: readonly string[]
  onChange: (values: string[]) => void
}

export function SingleChoice({ prompt, options, hint, name, value, onChange }: SingleChoiceProps) {
  return (
    <ChoiceField prompt={prompt} hint={hint}>
      {options.map((option) => (
        <label className="example-option" key={option.id}>
          <span>{option.label}</span>
          <input
            type="radio"
            name={name}
            value={option.id}
            checked={value === option.id}
            onChange={() => onChange(option.id)}
          />
        </label>
      ))}
    </ChoiceField>
  )
}

export function MultipleChoice({ prompt, options, hint, values, onChange }: MultipleChoiceProps) {
  return (
    <ChoiceField prompt={prompt} hint={hint}>
      {options.map((option) => (
        <label className="example-option" key={option.id}>
          <span>{option.label}</span>
          <input
            type="checkbox"
            value={option.id}
            checked={values.includes(option.id)}
            onChange={(event) =>
              onChange(
                event.currentTarget.checked
                  ? [...values, option.id]
                  : values.filter((value) => value !== option.id),
              )
            }
          />
        </label>
      ))}
    </ChoiceField>
  )
}

function ChoiceField({
  prompt,
  hint,
  children,
}: {
  prompt: string
  hint?: string
  children: ReactNode
}) {
  return (
    <fieldset className="example-fieldset">
      <legend>{prompt}</legend>
      {hint && <p className="example-hint">{hint}</p>}
      <div className="example-options">{children}</div>
    </fieldset>
  )
}
