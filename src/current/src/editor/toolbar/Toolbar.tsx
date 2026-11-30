import { Ellipsis } from "lucide-react"
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react"

import styles from "./Toolbar.module.css"

export interface ToolbarItem {
  id: string
  element: ReactNode
}

export interface ToolbarGroup {
  id: string
  side: "left" | "right"
  items: ToolbarItem[]
}

export interface ToolbarContribution {
  ownerId: string
  groups: ToolbarGroup[]
}

export type ToolbarState = Map<string, ToolbarContribution>

export interface ToolbarController {
  activate(unitName: string, ownerId: string, groups: ToolbarGroup[]): void
  deactivate(unitName: string, ownerId: string): void
  clear(): void
}

export function createToolbarController() {
  let state: ToolbarState = new Map()
  const listeners = new Set<() => void>()
  const publish = () => listeners.forEach((listener) => listener())

  return {
    activate(unitName: string, ownerId: string, groups: ToolbarGroup[]) {
      state = new Map(state).set(unitName, { ownerId, groups })
      publish()
    },
    deactivate(unitName: string, ownerId: string) {
      if (state.get(unitName)?.ownerId !== ownerId) return
      state = new Map(state)
      state.delete(unitName)
      publish()
    },
    clear() {
      if (state.size === 0) return
      state = new Map()
      publish()
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getSnapshot: () => state,
  }
}

export const ToolbarContext = createContext<ToolbarController | null>(null)

export function useToolbar(): ToolbarController {
  const controller = useContext(ToolbarContext)
  if (!controller) throw new Error("Toolbar provider missing.")
  return controller
}

export function ToolbarButton({
  icon,
  label,
  active = false,
  onClick,
}: {
  icon: ReactNode
  label: string
  active?: boolean
  onClick: () => void
}) {
  return (
    <button
      className={styles.button}
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {icon}
    </button>
  )
}

type Store = ReturnType<typeof createToolbarController>

export function Toolbar({ controller }: { controller: Store }) {
  const contributions = useSyncExternalStore(controller.subscribe, controller.getSnapshot)
  const groups = [...contributions.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([unit, contribution]) =>
      contribution.groups.map((group) => ({ ...group, key: `${unit}:${group.id}` })),
    )
    .sort((a, b) => (a.side === b.side ? 0 : a.side === "left" ? -1 : 1))
  const host = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(Infinity)
  const [open, setOpen] = useState(false)

  useLayoutEffect(() => {
    const toolbar = host.current
    if (!toolbar) return
    const measure = () => setVisible(countVisibleGroups(toolbar))
    const observer = new ResizeObserver(measure)
    observer.observe(toolbar)
    toolbar
      .querySelectorAll<HTMLElement>("[data-toolbar-group]")
      .forEach((node) => observer.observe(node))
    measure()
    return () => observer.disconnect()
  }, [contributions, visible])

  const renderGroup = (group: (typeof groups)[number]) => (
    <div key={group.key} className={styles.group} data-toolbar-group>
      {group.items.map((item) => (
        <span key={item.id} className={styles.item}>
          {item.element}
        </span>
      ))}
    </div>
  )
  const shown = groups.slice(0, visible)
  const left = shown.filter((group) => group.side === "left")
  const right = shown.filter((group) => group.side === "right")
  const excess = groups.slice(visible)

  return (
    <div ref={host} className={styles.toolbar} role="toolbar" aria-label="Werkzeuge">
      <div className={styles.side}>{left.map(renderGroup)}</div>
      <div className={styles.side}>{right.map(renderGroup)}</div>
      {excess.length > 0 && (
        <div className={styles.overflow}>
          <button
            type="button"
            className={styles.button}
            aria-label="Weitere Werkzeuge"
            aria-expanded={open}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setOpen(!open)}
          >
            <Ellipsis size={20} />
          </button>
          <div className={styles.popover} hidden={!open}>
            {excess.map(renderGroup)}
          </div>
        </div>
      )}
    </div>
  )
}

function countVisibleGroups(toolbar: HTMLDivElement) {
  const widths = Array.from(
    toolbar.querySelectorAll<HTMLElement>("[data-toolbar-group]"),
    (node) => node.offsetWidth + 12,
  )
  const space = toolbar.clientWidth - 32
  let used = widths.reduce((sum, width) => sum + width, 0)
  let count = widths.length
  if (used > space) {
    used += 48
    while (count > 0 && used > space) used -= widths[--count] ?? 0
  }
  return count
}
