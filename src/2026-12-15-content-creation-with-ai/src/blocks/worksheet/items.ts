import { array, count, object, type Schema, type StoredValue } from "@editor/schema"

import {
  arrangementElement,
  type ElementSnapshot,
  type StoredElement,
} from "../arrangement/element.ts"

const entries = array(object({ position: count(), child: arrangementElement }))

interface WorksheetItems extends StoredValue<readonly ElementSnapshot[]> {
  children(): StoredElement[]
  insert(beforeId: string | undefined, item: ElementSnapshot): void
  remove(id: string): void
  move(id: string, direction: -1 | 1): void
}

// Keep the public snapshot ordered without relocating live Yjs nodes on a move.
export const worksheetItems: Schema<readonly ElementSnapshot[], WorksheetItems, "array"> = {
  defaultValue: () => [arrangementElement.defaultValue()],

  create(store, snapshot) {
    return entries.create(
      store,
      snapshot.map((child, position) => ({ position, child })),
    )
  },

  bind(store, ref) {
    const items = entries.bind(store, ref)
    function ordered() {
      return items
        .map((entry) => ({ entry, id: entry.child.id }))
        .sort((a, b) => {
          return a.entry.position.get() - b.entry.position.get() || compareIds(a.id, b.id)
        })
    }

    return {
      children: () => ordered().map(({ entry }) => entry.child),
      snapshot: () => ordered().map(({ entry }) => entry.child.snapshot()),

      insert(beforeId, child) {
        const rows = ordered()
        const position =
          beforeId === undefined ? rows.length : rows.findIndex(({ id }) => id === beforeId)
        if (position === -1) return
        store.transact(() => {
          items.insert(items.length, { position, child })
          rows.forEach(({ entry }, index) => {
            entry.position.set(index < position ? index : index + 1)
          })
        })
      },

      remove(id) {
        const index = items.children().findIndex((entry) => entry.child.id === id)
        if (index !== -1) items.remove(index)
      },

      move(id, direction) {
        const rows = ordered()
        const index = rows.findIndex((row) => row.id === id)
        const moving = rows[index]
        const neighbor = rows[index + direction]
        if (!moving || !neighbor) return
        rows[index] = neighbor
        rows[index + direction] = moving
        store.transact(() => {
          rows.forEach(({ entry }, position) => entry.position.set(position))
        })
      },
    }
  },
}

function compareIds(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0
}
