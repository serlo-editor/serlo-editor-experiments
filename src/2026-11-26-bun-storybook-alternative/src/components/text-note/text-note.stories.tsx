import { TextNote } from "./text-note"

export function Empty() {
  return <TextNote />
}

export function Draft() {
  return <TextNote initialText="Heute habe ich etwas Neues gelernt." />
}

export function Readonly() {
  return <TextNote initialText="Ein schöner Tag im Park." readOnly />
}
