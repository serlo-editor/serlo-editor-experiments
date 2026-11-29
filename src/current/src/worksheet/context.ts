import {
  createContext,
  createElement,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react"

import type { Editor, Worksheet } from "./editor.ts"

type ContextEditor = Worksheet & Pick<Editor, "setMode">

export const EditorContext = createContext<ContextEditor | null>(null)

export function WorksheetRevisionProvider({
  worksheet,
  children,
}: {
  worksheet: ContextEditor
  children: ReactNode
}) {
  useSyncExternalStore(worksheet.subscribe, worksheet.getRevision, worksheet.getRevision)

  return createElement(EditorContext.Provider, { value: worksheet }, children)
}

export function useEditor(): ContextEditor {
  const editor = useContext(EditorContext)
  if (!editor) throw new Error("Editor provider missing.")
  return editor
}

export const WorksheetContext = EditorContext
export const useWorksheet = useEditor
