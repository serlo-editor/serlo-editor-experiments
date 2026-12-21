import { expect, mock, spyOn, test } from "bun:test"

import type { DurableObjectState } from "@cloudflare/workers-types"
import { Awareness } from "y-protocols/awareness"
import * as Y from "yjs"

import { demoRoomId } from "../src/demo/initial-content"
import { Root } from "../src/editor/content"
import { createDocument } from "../src/editor/schema/document"
import { YjsNodeStore } from "../src/editor/storage/yjs"

mock.module("cloudflare:workers", () => ({
  env: {},
  DurableObject: class {
    constructor(protected ctx: DurableObjectState) {}
  },
}))

const { Document } = await import("./index")

test("a demo room resets persisted edits after inactivity without replacing connected peers' roots", async () => {
  const data = new Map<string, unknown>()
  let alarm: number | undefined
  const context = {
    id: { name: demoRoomId("free-text") },
    storage: {
      async get(key: string) {
        return structuredClone(data.get(key))
      },
      async put(key: string, value: unknown) {
        data.set(key, structuredClone(value))
      },
      async setAlarm(time: number) {
        alarm = time
      },
    },
  }
  // The fake worker provides the Durable Object operations exercised by these hooks.
  const room = new Document(context as DurableObjectState, {})
  const peer = new Y.Doc()
  const now = spyOn(Date, "now").mockReturnValue(1000)

  try {
    await room.onLoad()
    room.document.on("update", (update: Uint8Array) => Y.applyUpdate(peer, update))
    Y.applyUpdate(peer, Y.encodeStateAsUpdate(room.document))
    const editor = bindEditor(peer)
    expect(editor.snapshot()).toEqual([expect.objectContaining({ minLength: 50 })])
    expect(alarm).toBeUndefined()

    const exercise = editor.root.children()[0]
    if (exercise?.type !== "free-text") throw new Error("Expected a free-text exercise")
    exercise.field("minLength").set(25)
    Y.applyUpdate(room.document, Y.encodeStateAsUpdate(peer))
    await room.onSave()
    expect(alarm).toBe(1000 + 15 * 60 * 1000)

    // Wake a new Durable Object instance from storage before the deadline.
    const woken = new Document(context as DurableObjectState, {})
    try {
      await woken.onLoad()
      woken.document.on("update", (update: Uint8Array) => Y.applyUpdate(peer, update))
      expect(bindEditor(woken.document).snapshot()).toEqual(editor.snapshot())
      expect(editor.snapshot()).toEqual([expect.objectContaining({ minLength: 25 })])

      now.mockReturnValue(1000 + 15 * 60 * 1000)
      alarm = undefined // Durable Object alarms are consumed at delivery.
      await woken.onAlarm()
      await woken.onSave()
      expect(editor.snapshot()).toEqual([expect.objectContaining({ minLength: 50 })])
      expect(alarm).toBeUndefined()
    } finally {
      woken.document.destroy()
    }

    const reopened = new Document(context as DurableObjectState, {})
    try {
      await reopened.onLoad()
      expect(bindEditor(reopened.document).snapshot()).toEqual(editor.snapshot())
    } finally {
      reopened.document.destroy()
    }
  } finally {
    now.mockRestore()
    peer.destroy()
    room.document.destroy()
  }
})

function bindEditor(doc: Y.Doc) {
  return createDocument(new YjsNodeStore({ doc, awareness: new Awareness(doc) }), Root, [])
}
