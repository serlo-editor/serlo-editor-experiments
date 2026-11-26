import { MultipleChoice } from "../multiple-choice"

export function SingleChoice({ mode }: { mode: "edit" | "answer" | "feedback" }) {
  return <MultipleChoice mode={mode} selection="single" />
}
