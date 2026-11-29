import { createContext, useContext } from "react"

import type { Editor, Worksheet } from "./editor.ts"

type ContextEditor = Worksheet & Pick<Editor, "setMode">

export const EditorContext = createContext<ContextEditor | null>(null)

export function useEditor(): ContextEditor {
  const editor = useContext(EditorContext)
  if (!editor) throw new Error("Editor provider missing.")
  return editor
}
