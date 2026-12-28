import { array, count, createItems, object, type Schema, type StoredValue } from "@editor/schema"

import {
  arrangementElement,
  type ElementSnapshot,
  type StoredElement,
} from "../arrangement/element.ts"

const position = count()
const entries = array(object({ position, child: arrangementElement }))

interface WorksheetItems extends StoredValue<readonly ElementSnapshot[]> {
  children(): StoredElement[]
  insert(beforeId: string | undefined, item: ElementSnapshot): void
  remove(id: string): void
  move(id: string, direction: -1 | 1): void
}

// Keep the public snapshot ordered without relocating live Yjs nodes on a move.
export const worksheetItems: Schema<readonly ElementSnapshot[], WorksheetItems> = {
  defaultValue: () => [arrangementElement.defaultValue()],

  create(store, snapshot) {
    // Create entries by hand so that error paths match the snapshot, which has no entries.
    return store.array.create(
      createItems(snapshot, (child, index) =>
        store.map.create({
          position: position.create(store, index),
          child: arrangementElement.create(store, child),
        }),
      ),
    )
  },

  bind(store, ref) {
    const items = entries.bind(store, ref)
    function ordered() {
      return items
        .map((entry) => entry)
        .sort((a, b) => {
          return a.position.get() - b.position.get() || compareIds(a.child.id, b.child.id)
        })
    }

    return {
      children: () => ordered().map((entry) => entry.child),
      snapshot: () => ordered().map((entry) => entry.child.snapshot()),

      insert(beforeId, child) {
        const rows = ordered()
        const position =
          beforeId === undefined
            ? rows.length
            : rows.findIndex((entry) => entry.child.id === beforeId)
        if (position === -1) return
        store.transact(() => {
          items.insert(items.length, { position, child })
          rows.forEach((entry, index) => {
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
        const index = rows.findIndex((entry) => entry.child.id === id)
        const moving = rows[index]
        const neighbor = rows[index + direction]
        if (!moving || !neighbor) return
        rows[index] = neighbor
        rows[index + direction] = moving
        store.transact(() => {
          rows.forEach((entry, position) => entry.position.set(position))
        })
      },
    }
  },
}

function compareIds(a: string, b: string) {
  return a < b ? -1 : a > b ? 1 : 0
}
