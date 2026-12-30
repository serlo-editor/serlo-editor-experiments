import type { RichTextEditor, RichTextEditorConfig, RichTextJSON } from "@editor/rich-text"
import { isRichTextId, type DocumentStore, type Ref, type RichTextId } from "@editor/store"
import type { JSONValue } from "@editor/utils"

import type { StoredValueOf } from "./types.ts"

export type StoredRichText = StoredValueOf<ReturnType<typeof richText>>

/** Stores an editor ID in a cell; snapshots contain only ProseMirror JSON. */
export function richText(config: RichTextEditorConfig) {
  return class {
    static defaultValue(): RichTextJSON {
      return {
        type: "doc",
        content: [{ type: config.definition.mode === "inline" ? "inlineBlock" : "paragraph" }],
      }
    }

    static create(store: DocumentStore, content: RichTextJSON) {
      const editorId = store.editor.create({ ...config, defaultContent: content })
      return store.cell.create({ kind: "richText", editorId })
    }

    static bind(store: DocumentStore, ref: Ref) {
      return new this(store, ref)
    }

    readonly id: RichTextId

    constructor(
      private store: DocumentStore,
      ref: Ref,
    ) {
      this.id = readRichTextId(store.cell.get(ref))
    }

    getEditor(): RichTextEditor {
      return this.store.editor.get(this.id, config)
    }

    snapshot(): RichTextJSON {
      return this.getEditor().getDocJSON() as RichTextJSON
    }
  }
}

function readRichTextId(value: JSONValue): RichTextId {
  if (
    typeof value === "object" &&
    value !== null &&
    "kind" in value &&
    value.kind === "richText" &&
    "editorId" in value &&
    isRichTextId(value.editorId)
  ) {
    return value.editorId
  }
  throw new TypeError("Expected rich-text cell.")
}
