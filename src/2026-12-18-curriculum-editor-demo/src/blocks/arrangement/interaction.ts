import type { Editor } from "@editor/editor"
import type { exercise, SnapshotOf, StoredBlock } from "@editor/schema"

import type { arrangementPolicy } from "./policy.ts"

type PracticePolicy = Extract<SnapshotOf<typeof arrangementPolicy>, { type: "practice" }>
type BoundBlock = StoredBlock<string, {}>
type InspectResponse = Pick<ReturnType<typeof exercise>, "inspect">
type PracticeItem = BoundBlock & {
  readonly definition: BoundBlock["definition"] & Partial<InspectResponse>
}
type PracticeCheck = {
  items: readonly PracticeItem[]
  editor: Pick<Editor, "answers" | "attempts">
  retries: PracticePolicy["retries"]
}

export function isExhausted(count: number, retries: PracticePolicy["retries"]): boolean {
  return retries !== "unlimited" && count >= 1 + retries
}

export function canCheckPractice(check: PracticeCheck): boolean {
  return !eligibleResponses(check).next().done
}

/** Returns whether any attempts were recorded. Automatic feedback is not stored. */
export function checkPractice(check: PracticeCheck & { editor: Pick<Editor, "batch"> }): boolean {
  const updates: { id: string; count: number }[] = []
  for (const { id, count, evaluate } of eligibleResponses(check)) {
    evaluate()
    const nextCount = count + 1
    if (!Number.isSafeInteger(nextCount)) throw new RangeError("Attempt count exceeds safe range.")
    updates.push({ id, count: nextCount })
  }
  if (updates.length === 0) return false

  // Transactions batch notifications but do not roll back writes on error.
  const { editor } = check
  editor.batch(() => {
    for (const { id, count } of updates) editor.attempts.set(id, count)
  })
  return true
}

function* eligibleResponses({ items, editor, retries }: PracticeCheck) {
  for (const item of items) {
    if (!item.definition.inspect) continue
    const count = editor.attempts.get(item.id)?.get() ?? 0
    if (isExhausted(count, retries)) continue
    const response = item.definition.inspect(item, editor)
    if (response.hasAnswer && response.evaluate) {
      yield { id: item.id, count, evaluate: response.evaluate }
    }
  }
}
