import { FormattingToolbar } from "./formatting-toolbar"

export function Interactive() {
  return <FormattingToolbar />
}

export function Formatted() {
  return <FormattingToolbar initialActive={["Bold", "Italic"]} />
}

export function Readonly() {
  return <FormattingToolbar initialActive={["Underline"]} disabled />
}
