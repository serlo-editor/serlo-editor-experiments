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

export function PrefilledAnswer() {
  return <MultipleChoice mode="answer" initialSelection={["Bearberries"]} />
}

export function IncorrectFeedback() {
  return <MultipleChoice mode="feedback" initialSelection={["Wolfberries"]} />
}
