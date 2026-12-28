import {
  hasExpressionEvaluator,
  subscribeToExpressionEvaluator,
} from "@editor/utils/math-expression"
import { useSyncExternalStore } from "react"

import type { Editor } from "./editor.ts"

/** Renders again when the document changes or when answers become ready to be evaluated. */
export function useEditorRevision(editor: Editor) {
  useSyncExternalStore(editor.subscribe, editor.getRevision)
  useSyncExternalStore(subscribeToExpressionEvaluator, hasExpressionEvaluator)
}
