import { expect, test } from "bun:test"

import { CurriculumDocument, updateSelection } from "./document.ts"
import { openRoom, openSession } from "./session.ts"

test("simultaneous peers merge conflicting moves and independent metadata; undo stays local", async () => {
  const room = crypto.randomUUID()
  const first = openSession(new BroadcastChannel(room))
  const second = openSession(new BroadcastChannel(room))
  const doc = (session: typeof first) => new CurriculumDocument(session.editor)
  const domains = (session: typeof first) => {
    const value = doc(session).areas.get("daten")?.competencies[0]?.value.contentDomainIds
    if (!value) throw new Error("Missing fixture")
    return value
  }
  try {
    first.change(() => doc(first).reparent("daten", "gleichungen"))
    second.change(() => doc(second).reparent("gleichungen", "daten"))
    first.change(() => updateSelection(domains(first), ["data"], ["data", "patterns"]))
    second.change(() => updateSelection(domains(second), ["data"], ["data", "numbers"]))

    await waitFor(
      () =>
        domains(first).keys().includes("numbers") && domains(second).keys().includes("patterns"),
    )
    expect(doc(first).snapshot()).toEqual(doc(second).snapshot())
    expect(doc(first).areas.size).toBe(9)
    expect(doc(first).parentOf("daten")).toBe("")
    expect(doc(second).parentOf("gleichungen")).toBe("daten")

    first.history.undo()
    await waitFor(() => !domains(second).keys().includes("patterns"))
    expect(domains(second).keys().sort()).toEqual(["data", "numbers"])
  } finally {
    first.close()
    second.close()
  }
})

test("default local rooms share a content reset and its undo", async () => {
  const signal = new AbortController().signal
  const first = (await openRoom(undefined, signal))?.session
  const second = (await openRoom(undefined, signal))?.session
  try {
    if (!first || !second) throw new Error("Missing local session")
    const doc = (session: typeof first) => new CurriculumDocument(session.editor)
    const initial = doc(first).snapshot()
    const added = second.change(() => doc(second).addArea("daten"))
    await waitFor(() => doc(first).areas.has(added))

    first.change(first.editor.resetContent)
    await waitFor(() => !doc(second).areas.has(added))
    expect(doc(first).snapshot()).toEqual(initial)
    expect(doc(second).snapshot()).toEqual(initial)

    first.history.undo()
    await waitFor(() => doc(second).areas.has(added))
    expect(doc(first).snapshot()).toEqual(doc(second).snapshot())
  } finally {
    first?.close()
    second?.close()
  }
})

async function waitFor(condition: () => boolean) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (condition()) return
    await Bun.sleep(10)
  }
  throw new Error("Timed out waiting for collaboration")
}
