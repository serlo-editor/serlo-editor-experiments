import type { Node } from "prosekit/pm/model"

/** Whether there is anything to show; a formula or an image counts without any text. */
export function hasContent(doc: Node): boolean {
  let found = doc.textContent.trim() !== ""
  doc.descendants((node) => {
    if (node.isAtom && !node.isText) found = true
    return !found
  })
  return found
}
