import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react"

export interface ToolbarItem {
  id: string
  side: "left" | "right"
  element: ReactNode
}

type Contribution = { owner: string; items: ToolbarItem[] }

type ToolbarContextValue = {
  contribution: Contribution | null
  toolbarRef: RefObject<HTMLDivElement | null>
  activate: (owner: string, items: ToolbarItem[]) => void
  clear: (owner: string) => void
}

const ToolbarContext = createContext<ToolbarContextValue | null>(null)

export function ToolbarProvider({ children }: { children: ReactNode }) {
  const [contribution, setContribution] = useState<Contribution | null>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const activate = useCallback(
    (owner: string, items: ToolbarItem[]) => setContribution({ owner, items }),
    [],
  )
  const clear = useCallback((owner: string) => {
    setContribution((current) => (current?.owner === owner ? null : current))
  }, [])
  const value = useMemo<ToolbarContextValue>(
    () => ({ contribution, toolbarRef, activate, clear }),
    [contribution, activate, clear],
  )
  return <ToolbarContext.Provider value={value}>{children}</ToolbarContext.Provider>
}

export function useToolbar() {
  const context = useContext(ToolbarContext)
  if (!context) throw new Error("Toolbar provider missing.")
  return context
}
