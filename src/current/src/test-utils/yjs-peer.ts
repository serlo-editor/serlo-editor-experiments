import { YjsDocumentStore } from "@editor/store"
import { Awareness, applyAwarenessUpdate, encodeAwarenessUpdate } from "y-protocols/awareness"
import * as Y from "yjs"

export function createPeer() {
  const doc = new Y.Doc()
  const awareness = new Awareness(doc)
  const stores: YjsDocumentStore[] = []

  return {
    doc,
    awareness,
    openStore(storeName = "test") {
      const store = new YjsDocumentStore({ doc, awareness, storeName })
      stores.push(store)
      return store
    },
    syncFrom(peer: { doc: Y.Doc }) {
      Y.applyUpdate(doc, Y.encodeStateAsUpdate(peer.doc))
    },
    syncPresenceFrom(peer: { awareness: Awareness }) {
      const remote = peer.awareness
      applyAwarenessUpdate(awareness, encodeAwarenessUpdate(remote, [remote.clientID]), "remote")
    },
    [Symbol.dispose]() {
      for (const store of stores) store.dispose()
      awareness.destroy()
      doc.destroy()
    },
  }
}
