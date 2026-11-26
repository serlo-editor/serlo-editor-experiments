import { MultipleChoice } from "./multiple-choice"

export function Edit() {
  return <MultipleChoice mode="edit" />
}

export function Answer() {
  return <MultipleChoice mode="answer" />
}

export function Feedback() {
  return <MultipleChoice mode="feedback" />
}
