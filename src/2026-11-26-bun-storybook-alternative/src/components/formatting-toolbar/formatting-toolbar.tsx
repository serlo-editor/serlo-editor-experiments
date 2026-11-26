import { useState } from "react"

type Format = "Bold" | "Italic" | "Underline"
const formats: Format[] = ["Bold", "Italic", "Underline"]

export function FormattingToolbar({
  initialActive = [],
  disabled = false,
}: {
  initialActive?: readonly Format[]
  disabled?: boolean
}) {
  const [active, setActive] = useState<Format[]>(() => [...initialActive])

  return (
    <div className="formatting-toolbar" role="group" aria-label="Text formatting">
      {formats.map((format) => (
        <button
          key={format}
          type="button"
          aria-pressed={active.includes(format)}
          disabled={disabled}
          onClick={() =>
            setActive((previous) =>
              previous.includes(format)
                ? previous.filter((value) => value !== format)
                : [...previous, format],
            )
          }
        >
          {format}
        </button>
      ))}
    </div>
  )
}
