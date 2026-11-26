import { SingleChoice } from "./single-choice"

export function Edit() {
  return <SingleChoice mode="edit" />
}

export function Answer() {
  return <SingleChoice mode="answer" />
}

export function Feedback() {
  return <SingleChoice mode="feedback" />
}
