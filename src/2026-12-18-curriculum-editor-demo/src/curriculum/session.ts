import { YjsDocumentStore } from "@editor/store"
import { ySyncPluginKey } from "y-prosemirror"
import { applyAwarenessUpdate, Awareness, encodeAwarenessUpdate } from "y-protocols/awareness"
import * as Y from "yjs"

import { openCurriculum } from "./document.ts"
import { initialCurriculum } from "./initial-curriculum.ts"

const storeName = "curriculum"
// Change the room version whenever the seed or its storage format changes.
const channelName = "serlo:mathematik-7:v1"
const remote = Symbol("broadcast-channel")
const colors = ["#5364c8", "#0b766c", "#a24920", "#a13679", "#1764a0"]

type Message =
  | { type: "request"; vector: Uint8Array }
  | { type: "document" | "presence"; update: Uint8Array }

export function openSession(channel?: BroadcastChannel) {
  const doc = new Y.Doc()
  Y.applyUpdate(doc, sharedSeed())
  const awareness = new Awareness(doc)
  const store = new YjsDocumentStore({ doc, awareness, storeName })
  const editor = openCurriculum(store, initialCurriculum)
  const history = new Y.UndoManager(doc, { trackedOrigins: new Set([store, ySyncPluginKey]) })
  const user = {
    name: `Tab ${String(doc.clientID).slice(-4)}`,
    color: colors[doc.clientID % colors.length] ?? "#5364c8",
  }
  awareness.setLocalStateField("user", user)

  let closed = false
  const send = (message: Message) => {
    if (!closed) channel?.postMessage(message)
  }
  if (channel) {
    channel.onmessage = ({ data }: MessageEvent<Message>) => {
      switch (data.type) {
        case "request":
          send({ type: "document", update: Y.encodeStateAsUpdate(doc, data.vector) })
          sendPresence()
          break
        case "document":
          Y.applyUpdate(doc, data.update, remote)
          break
        case "presence":
          applyAwarenessUpdate(awareness, data.update, remote)
          break
      }
    }
    doc.on("update", (update: Uint8Array, origin: unknown) => {
      if (origin !== remote) send({ type: "document", update })
    })
    awareness.on(
      "update",
      (
        { added, updated, removed }: { added: number[]; updated: number[]; removed: number[] },
        origin: unknown,
      ) => {
        if (origin !== remote && [...added, ...updated, ...removed].includes(doc.clientID))
          sendPresence()
      },
    )
    send({ type: "request", vector: Y.encodeStateVector(doc) })
    sendPresence()
  }

  return {
    editor,
    awareness,
    history,
    leave: () => awareness.setLocalState(null),
    rejoin: () => awareness.setLocalState({ user }),
    change<T>(write: () => T): T {
      history.stopCapturing()
      try {
        return write()
      } finally {
        history.stopCapturing()
      }
    },
    close() {
      if (closed) return
      awareness.setLocalState(null)
      closed = true
      channel?.close()
      history.destroy()
      editor.dispose()
      store.dispose()
      awareness.destroy()
      doc.destroy()
    },
  }

  function sendPresence() {
    send({ type: "presence", update: encodeAwarenessUpdate(awareness, [doc.clientID]) })
  }
}

export type Session = ReturnType<typeof openSession>

export function openLocalRoom() {
  return openSession(
    typeof BroadcastChannel === "undefined" ? undefined : new BroadcastChannel(channelName),
  )
}

let seed: Uint8Array | undefined
function sharedSeed() {
  if (seed) return seed
  // Each tab imports the same Yjs operations. Simultaneous first opens therefore
  // merge instead of competing to own the document root or rich-text fragments.
  const doc = new Y.Doc()
  doc.clientID = 0
  const awareness = new Awareness(doc)
  let slot = 0
  const store = new YjsDocumentStore({
    doc,
    awareness,
    storeName,
    createRichTextId: () => `rich-text:seed-${++slot}`,
  })
  const editor = openCurriculum(store, initialCurriculum)
  seed = Y.encodeStateAsUpdate(doc)
  editor.dispose()
  store.dispose()
  awareness.destroy()
  doc.destroy()
  return seed
}
