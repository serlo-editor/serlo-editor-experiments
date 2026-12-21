import { expect, test } from "bun:test"

import { CurriculumDocument, updateSelection } from "./document.ts"
import { openSession } from "./session.ts"

test("reparenting preserves IDs and competency content and derives new numbering", () => {
  const session = openSession()
  try {
    const doc = () => new CurriculumDocument(session.editor)
    const original = doc()
      .snapshot()
      .learningAreas.find(({ id }) => id === "daten")
    doc().reparent("daten", "terme-aufstellen")
    expect(doc().areas.get("daten")?.code).toBe("M7 1.1.1")
    expect(doc().snapshot().learningAreas[0]?.learningAreas[0]?.learningAreas[0]).toEqual(original)

    doc().reparent("terme", "daten")
    expect(doc().areas.get("terme")?.code).toBe("M7 1")
    session.history.undo()
    expect(doc().areas.get("daten")?.code).toBe("M7 4")
  } finally {
    session.close()
  }
})

test("deleting a subtree is undoable, including its rich text", () => {
  const session = openSession()
  try {
    const doc = () => new CurriculumDocument(session.editor)
    const before = doc().snapshot()
    doc().removeArea("terme")
    expect(doc().areas.has("terme-aufstellen")).toBe(false)
    expect(doc().areas.get("symmetrie")?.code).toBe("M7 1")
    session.history.undo()
    expect(doc().snapshot()).toEqual(before)
  } finally {
    session.close()
  }
})

test("duplicating and reordering a competency preserves independent metadata and text", () => {
  const session = openSession()
  try {
    const doc = () => new CurriculumDocument(session.editor)
    const original = doc().areas.get("daten")?.competencies[2]
    if (!original) throw new Error("Missing fixture")
    const copyId = doc().addCompetency("daten", original)
    doc().moveCompetency(copyId, -1)
    const items = doc().areas.get("daten")?.competencies ?? []
    expect(items.map(({ id }) => id).slice(-2)).toEqual([copyId, original.id])
    const copy = items.find(({ id }) => id === copyId)
    if (!copy) throw new Error("Missing copy")
    const domain = copy.value.contentDomainIds
    updateSelection(domain, domain.keys(), ["geometry", "geometry"])
    expect(copy.value.description.snapshot()).toEqual(original.value.description.snapshot())
    expect(domain.keys()).toEqual(["geometry"])
    expect(original.value.contentDomainIds.keys()).toEqual(["data"])
  } finally {
    session.close()
  }
})
