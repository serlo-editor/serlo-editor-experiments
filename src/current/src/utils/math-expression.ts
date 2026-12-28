import { normalizeOperators } from "./arithmetic.ts"

type Evaluate = (text: string) => number | undefined

let evaluate: Evaluate | undefined
let loading: Promise<void> | undefined
const listeners = new Set<() => void>()

/** Calculates with functions and constants. Undefined while mathjs, which is large, still loads. */
export function getExpressionEvaluator(): Evaluate | undefined {
  // a failed download is tried again the next time an evaluator is needed
  if (!evaluate) loadExpressionEvaluator().catch(console.error)
  return evaluate
}

export function loadExpressionEvaluator(): Promise<void> {
  loading ??= import("mathjs/number").then(
    (mathjs) => {
      evaluate = (text) => {
        try {
          const value: unknown = mathjs.evaluate(
            normalizeOperators(text).replace(/(\d),(?=\d)/g, "$1."),
          )
          return typeof value === "number" && Number.isFinite(value) ? value : undefined
        } catch {
          return undefined
        }
      }
      for (const listener of listeners) listener()
    },
    (error: unknown) => {
      loading = undefined
      throw error
    },
  )
  return loading
}

export function subscribeToExpressionEvaluator(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function hasExpressionEvaluator(): boolean {
  return evaluate !== undefined
}
