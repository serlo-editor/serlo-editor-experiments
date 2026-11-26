import { TextNote } from "./text-note"

export function Empty() {
  return <TextNote />
}

export function Draft() {
  return <TextNote initialText={"First line\nSecond line"} />
}

export function Readonly() {
  return <TextNote initialText="Submitted answer cannot be edited." readOnly />
}
