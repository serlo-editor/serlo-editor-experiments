import { TextAnswer } from "./text-answer"

export function Empty() {
  return <TextAnswer />
}

export function Filled() {
  return <TextAnswer initialAnswer="Bearberries" />
}
