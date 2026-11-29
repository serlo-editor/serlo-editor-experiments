import { afterEach, beforeEach, describe } from "bun:test"

import { FlatDocumentStore, type DocumentStore, YjsDocumentStore } from "@editor/store"
import { Awareness } from "y-protocols/awareness"
import * as Y from "yjs"

export function describeWithStores(
  name: string,
  // Shared behavioral tests erase backend-specific reference types, never mixing stores.
  callback: (getStore: () => DocumentStore<any>) => void,
): void {
  describe(name, () => {
    describe("FlatDocumentStore", () => {
      let store!: FlatDocumentStore

      beforeEach(() => {
        store = new FlatDocumentStore()
      })
      afterEach(() => store.dispose())
      callback(() => store)
    })

    describe("YjsDocumentStore", () => {
      let store!: YjsDocumentStore
      let doc!: Y.Doc

      beforeEach(() => {
        doc = new Y.Doc()
        store = new YjsDocumentStore({ doc, awareness: new Awareness(doc), storeName: "test" })
      })
      afterEach(() => {
        store.dispose()
        doc.destroy()
      })
      callback(() => store)
    })
  })
}
