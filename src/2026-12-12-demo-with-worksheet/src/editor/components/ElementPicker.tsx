import { Plus } from "lucide-react"
import { useId, useRef } from "react"

/** Native auto popover supplies outside-click dismissal, Escape, and trigger focus. */
export function ElementPicker<Child>({
  choices,
  onSelect,
}: {
  choices: readonly { label: string; create(): Child }[]
  onSelect(child: Child): void
}) {
  const id = useId()
  const anchor = `--worksheet-${id.replaceAll(":", "")}`
  const popover = useRef<HTMLDivElement>(null)

  return (
    <div className="worksheet__insertion">
      <button
        type="button"
        className="worksheet__insert"
        popoverTarget={id}
        style={{ anchorName: anchor }}
      >
        <Plus size={16} aria-hidden="true" /> Element hinzufügen
      </button>
      <div
        ref={popover}
        id={id}
        popover="auto"
        className="worksheet__picker"
        role="group"
        aria-label="Element auswählen"
        style={{ positionAnchor: anchor }}
      >
        {choices.map(({ label, create }) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              popover.current?.hidePopover()
              onSelect(create())
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
