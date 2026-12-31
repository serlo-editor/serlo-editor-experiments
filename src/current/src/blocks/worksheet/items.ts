import { array, count, mapSnapshot, object } from "@editor/schema"
import type { DocumentStore, Ref } from "@editor/store/index.ts"

import { arrangementElement, type ElementSnapshot } from "../arrangement/element.ts"

// Move by updating positions, not by relocating live Yjs nodes.
class WorksheetItems extends array(object({ position: count(), child: arrangementElement })) {
  static override bind(store: DocumentStore, ref: Ref) {
    return new this(store, ref)
  }

  orderedChildren() {
    return this.orderedEntries().map((entry) => entry.child)
  }

  insertBefore(beforeId: string | undefined, child: ElementSnapshot) {
    const rows = this.orderedEntries()
    const position =
      beforeId === undefined ? rows.length : rows.findIndex((entry) => entry.child.id === beforeId)
    if (position === -1) return
    this.store.transact(() => {
      this.insert(this.length, { position, child })
      rows.forEach((entry, index) => entry.position.set(index < position ? index : index + 1))
    })
  }

  removeById(id: string) {
    const index = this.children().findIndex((entry) => entry.child.id === id)
    if (index !== -1) this.remove(index)
  }

  move(id: string, direction: -1 | 1) {
    const rows = this.orderedEntries()
    const index = rows.findIndex((entry) => entry.child.id === id)
    const moving = rows[index]
    const neighbor = rows[index + direction]
    if (!moving || !neighbor) return
    rows[index] = neighbor
    rows[index + direction] = moving
    this.store.transact(() => {
      rows.forEach((entry, position) => entry.position.set(position))
    })
  }

  private orderedEntries() {
    return this.map((entry) => ({ entry, position: entry.position.get(), child: entry.child }))
      .sort(compareEntries)
      .map(({ entry }) => entry)
  }
}

export const worksheetItems = mapSnapshot(WorksheetItems, {
  isSnapshot: (value): value is readonly ElementSnapshot[] =>
    Array.isArray(value) && value.every((item) => arrangementElement.isSnapshot(item)),
  fromStored: (entries) => [...entries].sort(compareEntries).map(({ child }) => child),
  toStored: (children: readonly ElementSnapshot[]) =>
    children.map((child, position) => ({ position, child })),
})

function compareEntries(
  a: { position: number; child: { id: string } },
  b: { position: number; child: { id: string } },
) {
  return a.position - b.position || (a.child.id < b.child.id ? -1 : a.child.id > b.child.id ? 1 : 0)
}
