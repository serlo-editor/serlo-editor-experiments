import type { DurableObjectNamespace } from "@cloudflare/workers-types"
import { routePartykitRequest } from "partyserver"
import { YServer } from "y-partyserver"
import * as Y from "yjs"

import { demoRoomId, exerciseTypes } from "../src/demo/initial-content"
import { Root, type RootSnapshot } from "../src/editor/content"
import { createDocument } from "../src/editor/schema/document"
import { YjsNodeStore } from "../src/editor/storage/yjs"

const storageKey = "document"
const resetAfterMs = 15 * 60 * 1000

interface SavedRoom {
  update: Uint8Array
  resetAt?: number
}

interface Env {
  Document: DurableObjectNamespace<Document>
}

/** Serves `/parties/document/:room` for the editor's `PartyServerBackend`. */
export default {
  async fetch(request: Request, env: Env) {
    return (await routePartykitRequest(request, env)) ?? new Response("Not found", { status: 404 })
  },
}

/** One Durable Object per room; its Yjs state survives hibernation in Durable Object storage. */
export class Document extends YServer {
  static override options = { hibernate: true }

  private readonly store = new YjsNodeStore({
    doc: this.document,
    awareness: this.document.awareness,
  })
  private edited = false
  private resetAt: number | undefined

  private get createDefaults() {
    return exerciseTypes.find(({ id }) => demoRoomId(id) === this.name)?.content
  }

  override async onLoad() {
    const saved = await this.ctx.storage.get<SavedRoom | Uint8Array>(storageKey)
    if (saved instanceof Uint8Array) {
      Y.applyUpdate(this.document, saved)
      // Rooms saved by the old worker get their first deadline when they next wake.
      this.edited = true
      await this.onSave()
    } else if (saved) {
      Y.applyUpdate(this.document, saved.update)
      this.resetAt = saved.resetAt
    } else {
      const createDefaults = this.createDefaults
      if (createDefaults) {
        this.restoreDefaults(createDefaults())
        await this.persist()
      }
    }

    this.document.on("update", (_update, _origin, _doc, transaction) => {
      // Only incoming client changes extend the deadline, not the reset itself.
      if (!transaction.local) this.edited = true
    })
  }

  override async onSave() {
    if (!this.edited) return
    this.edited = false
    this.resetAt = this.createDefaults ? Date.now() + resetAfterMs : undefined
    await this.persist()
  }

  override async onAlarm() {
    const createDefaults = this.createDefaults
    if (!createDefaults || this.resetAt === undefined) return
    // An edit may have arrived just before the alarm, ahead of the debounced save.
    if (this.edited) return this.onSave()
    if (this.resetAt > Date.now()) return this.ctx.storage.setAlarm(this.resetAt)

    this.restoreDefaults(createDefaults())
    this.resetAt = undefined
    await this.persist()
  }

  private restoreDefaults(defaults: RootSnapshot) {
    this.store.transact(() => {
      // Preserve the shared root array that existing editor sessions have bound to.
      const { root } = createDocument(this.store, Root, [])
      while (root.length > 0) root.remove(root.length - 1)
      defaults.forEach((unit, index) => root.insert(index, unit))
    })
  }

  private async persist() {
    const { storage } = this.ctx
    const room: SavedRoom = { update: Y.encodeStateAsUpdate(this.document) }
    if (this.resetAt === undefined) {
      await storage.put(storageKey, room)
    } else {
      room.resetAt = this.resetAt
      // Schedule the alarm and persist its matching document in one storage write batch.
      await Promise.all([storage.put(storageKey, room), storage.setAlarm(this.resetAt)])
    }
  }
}
