import { YjsDocumentStore } from "@editor/store"
import YProvider from "y-partyserver/provider"
import { ySyncPluginKey } from "y-prosemirror"
import { applyAwarenessUpdate, Awareness, encodeAwarenessUpdate } from "y-protocols/awareness"
import * as Y from "yjs"

import { openCurriculum } from "./document.ts"
import { initialCurriculum } from "./initial-curriculum.ts"

const storeName = "curriculum"
// Change the room version whenever the seed or its storage format changes.
const roomId = "serlo:mathematik-7:v1"
const syncTimeoutMs = 8000
const remote = Symbol("broadcast-channel")
const colors = ["#5364c8", "#0b766c", "#a24920", "#a13679", "#1764a0"]

type Message =
  | { type: "request"; vector: Uint8Array }
  | { type: "document" | "presence"; update: Uint8Array }

type RoomStatus = "local" | "offline" | "online" | "reconnecting"

export interface Room {
  session: ReturnType<typeof openSession>
  getStatus(): RoomStatus
  subscribeStatus(listener: () => void): () => void
}

export async function openRoom(
  host: string | undefined,
  signal: AbortSignal,
  collaborative = false,
): Promise<Room | undefined> {
  if (signal.aborted) return
  if (collaborative && host && navigator.onLine) {
    const doc = new Y.Doc()
    const provider = new YProvider(host, roomId, doc, {
      party: "document",
      disableBc: true,
      connect: false,
    })
    const synced = await waitForSync(
      provider,
      AbortSignal.any([signal, AbortSignal.timeout(syncTimeoutMs)]),
    )
    if (synced && !signal.aborted) {
      try {
        return {
          session: bindSession(doc, provider.awareness, () => provider.destroy()),
          getStatus: () => (provider.synced ? "online" : "reconnecting"),
          subscribeStatus(listener) {
            provider.on("synced", listener)
            return () => provider.off("synced", listener)
          },
        }
      } catch (error) {
        provider.destroy()
        doc.destroy()
        throw error
      }
    }
    provider.destroy()
    doc.destroy()
  }
  if (signal.aborted) return
  return {
    session: openSession(
      collaborative && typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel(roomId)
        : undefined,
    ),
    getStatus: () => (collaborative && host ? "offline" : "local"),
    subscribeStatus: () => () => {},
  }
}

export function openSession(channel?: BroadcastChannel) {
  const doc = new Y.Doc()
  const awareness = new Awareness(doc)
  let closed = false
  const session = bindSession(doc, awareness, () => {
    closed = true
    channel?.close()
  })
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
  return session

  function sendPresence() {
    send({ type: "presence", update: encodeAwarenessUpdate(awareness, [doc.clientID]) })
  }
}

function waitForSync(provider: YProvider, signal: AbortSignal) {
  return new Promise<boolean>((resolve) => {
    if (signal.aborted) return resolve(false)
    function finish(synced: boolean) {
      provider.off("synced", onSync)
      signal.removeEventListener("abort", onAbort)
      resolve(synced)
    }
    function onSync(synced: boolean) {
      if (synced) finish(true)
    }
    function onAbort() {
      finish(false)
    }
    provider.on("synced", onSync)
    signal.addEventListener("abort", onAbort)
    void provider.connect().catch(onAbort)
  })
}

function bindSession(doc: Y.Doc, awareness: Awareness, closeTransport: () => void) {
  // The byte-identical seed is safe even if two peers open an empty room together.
  Y.applyUpdate(doc, sharedSeed())
  const store = new YjsDocumentStore({ doc, awareness, storeName })
  const editor = openCurriculum(store, initialCurriculum)
  const history = new Y.UndoManager(doc, { trackedOrigins: new Set([store, ySyncPluginKey]) })
  const user = {
    name: `Tab ${String(doc.clientID).slice(-4)}`,
    color: colors[doc.clientID % colors.length] ?? "#5364c8",
  }
  awareness.setLocalStateField("user", user)

  let closed = false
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
      closeTransport()
      history.destroy()
      editor.dispose()
      store.dispose()
      doc.destroy()
    },
  }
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
