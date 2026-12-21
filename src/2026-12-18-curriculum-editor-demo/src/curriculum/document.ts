import { Editor } from "@editor/editor"
import { richTextDefinition } from "@editor/rich-text"
import {
  boolean,
  count,
  object,
  record,
  richText,
  string,
  type Schema,
  type SnapshotOf,
  type StoredValueOf,
} from "@editor/schema"
import type { DocumentStore, NodeRefs } from "@editor/store"
import type { JSONValue } from "@editor/utils"

import type { Competency, Curriculum, ID, LearningArea, Metadata } from "./model.ts"

type Placement = { parentId: ID; rank: number }
const root = ""
const placement = cell<Placement>(
  "Position",
  { parentId: root, rank: 0 },
  (value): value is Placement =>
    typeof value === "object" &&
    value !== null &&
    "parentId" in value &&
    typeof value.parentId === "string" &&
    "rank" in value &&
    typeof value.rank === "number" &&
    Number.isFinite(value.rank),
)
const lessons = cell<number | null>(
  "Unterrichtsstunden",
  null,
  (value): value is number | null =>
    value === null || (typeof value === "number" && Number.isSafeInteger(value) && value >= 0),
)
const selection = record(boolean())
const metadataFields = {
  educationalGoalIds: selection,
  crossReferenceIds: selection,
  resourceIds: selection,
}
const description = richText({
  definition: richTextDefinition.block({
    blocks: { paragraph: true },
    marks: { bold: true, italic: true },
  }),
})
const competency = object({
  ...metadataFields,
  placement,
  description,
  processCompetencyIds: selection,
  contentDomainIds: selection,
})
const area = object({ ...metadataFields, placement, title: string(), estimatedLessons: lessons })
const schema = object({
  id: string(),
  subjectId: string(),
  schoolTypeId: string(),
  grade: count(),
  areas: record(area),
  competencies: record(competency),
})
export type CurriculumEditor = Editor<typeof schema>
export type StoredArea = StoredValueOf<typeof area>
export type StoredCompetency = StoredValueOf<typeof competency>
export type Selection = StoredValueOf<typeof selection>
export type AreaNode = {
  id: ID
  code: string
  value: StoredArea
  learningAreas: AreaNode[]
  competencies: CompetencyNode[]
}
export type CompetencyNode = { id: ID; value: StoredCompetency }

export function openCurriculum<Refs extends NodeRefs>(
  store: DocumentStore<Refs>,
  initial: Curriculum,
) {
  return new Editor({ store, schema, initialContent: normalize(initial) })
}

/** A single placement cell moves a node without recreating its rich-text fragments. */
export class CurriculumDocument {
  readonly learningAreas: AreaNode[]
  readonly fundamentalCompetencies: CompetencyNode[]
  readonly areas = new Map<ID, AreaNode>()
  private readonly areaPositions: Map<ID, Placement>
  private readonly competencyPositions: Map<ID, Placement>

  constructor(readonly editor: CurriculumEditor) {
    const { areas, competencies, grade } = editor.content
    this.areaPositions = positions(areas)
    this.competencyPositions = positions(competencies)
    for (const [id, position] of this.competencyPositions) {
      if (!this.areaPositions.has(position.parentId))
        this.competencyPositions.set(id, { ...position, parentId: root })
    }
    repairHierarchy(this.areaPositions)
    const areaGroups = groups(this.areaPositions)
    const competencyGroups = groups(this.competencyPositions)
    const competenciesOf = (parentId: ID) =>
      (competencyGroups.get(parentId) ?? []).flatMap((id) => {
        const value = competencies.get(id)
        return value ? [{ id, value }] : []
      })
    const areasOf = (parentId: ID, prefix: string): AreaNode[] =>
      (areaGroups.get(parentId) ?? []).flatMap((id, index) => {
        const value = areas.get(id)
        if (!value) return []
        const code = `${prefix}${index + 1}`
        const node = {
          id,
          code,
          value,
          learningAreas: areasOf(id, `${code}.`),
          competencies: competenciesOf(id),
        }
        this.areas.set(id, node)
        return [node]
      })
    this.learningAreas = areasOf(root, `M${grade.get()} `)
    this.fundamentalCompetencies = competenciesOf(root)
  }

  orderedAreas(): AreaNode[] {
    return flattenAreas(this.learningAreas)
  }

  snapshot(): Curriculum {
    const { id, subjectId, schoolTypeId, grade } = this.editor.content
    return {
      id: id.get(),
      subjectId: subjectId.get(),
      schoolTypeId: schoolTypeId.get(),
      grade: grade.get(),
      fundamentalCompetencies: this.fundamentalCompetencies.map(exportCompetency),
      learningAreas: this.learningAreas.map(exportArea),
    }
  }

  addArea(parentId: ID = root): ID {
    const id = crypto.randomUUID()
    this.editor.content.areas.set(id, {
      ...area.defaultValue(),
      title: "Neuer Lernbereich",
      placement: append(this.areaPositions, parentId),
    })
    return id
  }

  removeArea(id: ID) {
    const node = this.areas.get(id)
    if (!node) return
    this.editor.batch(() => {
      const remove = (current: AreaNode) => {
        current.learningAreas.forEach(remove)
        current.competencies.forEach((item) => this.removeCompetency(item.id))
        this.editor.content.areas.remove(current.id)
      }
      remove(node)
    })
  }

  parentOf(id: ID): ID {
    return this.areaPositions.get(id)?.parentId ?? root
  }

  canReparent(id: ID, parentId: ID): boolean {
    if (!this.areas.has(id) || (parentId !== root && !this.areas.has(parentId))) return false
    for (let ancestor = parentId; ancestor !== root; ancestor = this.parentOf(ancestor)) {
      if (ancestor === id) return false
    }
    return true
  }

  reparent(id: ID, parentId: ID) {
    if (this.parentOf(id) === parentId || !this.canReparent(id, parentId)) return
    this.editor.content.areas.get(id)?.placement.set(append(this.areaPositions, parentId))
  }

  siblingsOf(id: ID): ID[] {
    return siblings(this.areaPositions, this.parentOf(id))
  }

  moveArea(id: ID, direction: -1 | 1) {
    this.reorder(this.editor.content.areas, this.areaPositions, id, direction)
  }

  addCompetency(parentId: ID = root, copy?: CompetencyNode): ID {
    const id = crypto.randomUUID()
    const initial = copy?.value.snapshot() ?? competency.defaultValue()
    this.editor.content.competencies.set(id, {
      ...initial,
      placement: append(this.competencyPositions, parentId),
    })
    return id
  }

  removeCompetency(id: ID) {
    this.editor.content.competencies.remove(id)
  }

  moveCompetency(id: ID, direction: -1 | 1) {
    this.reorder(this.editor.content.competencies, this.competencyPositions, id, direction)
  }

  private reorder(
    collection: { get(id: ID): { placement: StoredValueOf<typeof placement> } | undefined },
    index: Map<ID, Placement>,
    id: ID,
    direction: -1 | 1,
  ) {
    const position = index.get(id)
    if (!position) return
    const order = siblings(index, position.parentId)
    const from = order.indexOf(id)
    const to = from + direction
    if (to < 0 || to >= order.length) return
    order.splice(from, 1)
    const before = index.get(order[to - 1] ?? "")?.rank
    const after = index.get(order[to] ?? "")?.rank
    const rank =
      before === undefined
        ? (after ?? 1) - 1
        : after === undefined
          ? before + 1
          : (before + after) / 2
    if (
      Number.isFinite(rank) &&
      (before === undefined || rank > before) &&
      (after === undefined || rank < after)
    ) {
      collection.get(id)?.placement.set({ ...position, rank })
      return
    }
    // Concurrent moves can tie, and repeated bisection can exhaust numeric precision.
    order.splice(to, 0, id)
    this.editor.batch(() =>
      order.forEach((key, rank) =>
        collection.get(key)?.placement.set({ parentId: position.parentId, rank }),
      ),
    )
  }
}

export function updateSelection(value: Selection, previous: ID[], next: ID[]) {
  for (const id of new Set(next)) if (!previous.includes(id) && !value.get(id)) value.set(id, true)
  for (const id of previous) if (!next.includes(id)) value.remove(id)
}

function flattenAreas(items: AreaNode[]): AreaNode[] {
  return items.flatMap((item) => [item, ...flattenAreas(item.learningAreas)])
}

export function exportArea({ id, value, learningAreas, competencies }: AreaNode): LearningArea {
  const estimatedLessons = value.estimatedLessons.get()
  return {
    id,
    title: value.title.get(),
    ...(estimatedLessons === null ? {} : { estimatedLessons }),
    ...exportMetadata(value),
    learningAreas: learningAreas.map(exportArea),
    competencies: competencies.map(exportCompetency),
  }
}

export function exportCompetency({ id, value }: CompetencyNode): Competency {
  return {
    id,
    description: value.description.snapshot(),
    ...exportMetadata(value),
    processCompetencyIds: value.processCompetencyIds.keys().sort(),
    contentDomainIds: value.contentDomainIds.keys().sort(),
  }
}

function exportMetadata(value: Pick<StoredArea, keyof Metadata>): Metadata {
  return {
    educationalGoalIds: value.educationalGoalIds.keys().sort(),
    crossReferenceIds: value.crossReferenceIds.keys().sort(),
    resourceIds: value.resourceIds.keys().sort(),
  }
}

function positions(collection: {
  keys(): ID[]
  get(id: ID): { placement: StoredValueOf<typeof placement> } | undefined
}) {
  const index = new Map<ID, Placement>()
  for (const id of collection.keys()) {
    const value = collection.get(id)
    if (value) index.set(id, value.placement.get())
  }
  return index
}

function repairHierarchy(index: Map<ID, Placement>) {
  const paths = new Set<ID>()
  for (const id of index.keys()) {
    if (paths.has(id)) continue
    const path = new Set<ID>()
    let next = id
    for (let position = index.get(next); position && !paths.has(next); position = index.get(next)) {
      if (path.has(next)) {
        // Two legal concurrent moves can form a cycle. Detach the same node on every peer.
        const cycle = [...path].slice([...path].indexOf(next)).sort()
        const first = cycle[0]
        if (first) detach(first)
        break
      }
      path.add(next)
      if (position.parentId !== root && !index.has(position.parentId)) detach(next)
      next = position.parentId
    }
    for (const key of path) paths.add(key)
  }
  function detach(id: ID) {
    const position = index.get(id)
    if (position) index.set(id, { ...position, parentId: root })
  }
}

function groups(index: Map<ID, Placement>) {
  const byParent = new Map<ID, ID[]>()
  for (const [id, { parentId }] of index) {
    const group = byParent.get(parentId) ?? []
    group.push(id)
    byParent.set(parentId, group)
  }
  for (const ids of byParent.values()) sortByPosition(index, ids)
  return byParent
}

function siblings(index: Map<ID, Placement>, parentId: ID) {
  return sortByPosition(
    index,
    [...index].filter(([, position]) => position.parentId === parentId).map(([id]) => id),
  )
}

function sortByPosition(index: Map<ID, Placement>, ids: ID[]) {
  return ids.sort(
    (a, b) =>
      (index.get(a)?.rank ?? 0) - (index.get(b)?.rank ?? 0) || (a < b ? -1 : a === b ? 0 : 1),
  )
}

function append(index: Map<ID, Placement>, parentId: ID): Placement {
  const last = siblings(index, parentId).at(-1)
  return { parentId, rank: (last === undefined ? -1 : (index.get(last)?.rank ?? -1)) + 1 }
}

function normalize(initial: Curriculum): SnapshotOf<typeof schema> {
  const areas: Record<ID, SnapshotOf<typeof area>> = Object.create(null)
  const competencies: Record<ID, SnapshotOf<typeof competency>> = Object.create(null)
  const ids = new Set([root])
  const claim = (id: ID) => {
    if (ids.has(id)) throw new TypeError(`Doppelte oder leere ID: ${id}`)
    ids.add(id)
  }
  claim(initial.id)
  saveAreas(initial.learningAreas, root)
  saveCompetencies(initial.fundamentalCompetencies, root)
  return {
    id: initial.id,
    subjectId: initial.subjectId,
    schoolTypeId: initial.schoolTypeId,
    grade: initial.grade,
    areas,
    competencies,
  }

  function saveAreas(items: LearningArea[], parentId: ID) {
    items.forEach((item, rank) => {
      claim(item.id)
      areas[item.id] = {
        ...normalizeMetadata(item),
        title: item.title,
        estimatedLessons: item.estimatedLessons ?? null,
        placement: { parentId, rank },
      }
      saveCompetencies(item.competencies, item.id)
      saveAreas(item.learningAreas, item.id)
    })
  }

  function saveCompetencies(items: Competency[], parentId: ID) {
    items.forEach((item, rank) => {
      claim(item.id)
      competencies[item.id] = {
        ...normalizeMetadata(item),
        description: item.description,
        placement: { parentId, rank },
        processCompetencyIds: toRecord(item.processCompetencyIds),
        contentDomainIds: toRecord(item.contentDomainIds),
      }
    })
  }
}

function normalizeMetadata(item: Metadata) {
  return {
    educationalGoalIds: toRecord(item.educationalGoalIds),
    crossReferenceIds: toRecord(item.crossReferenceIds),
    resourceIds: toRecord(item.resourceIds),
  }
}

function toRecord(ids: ID[]) {
  return Object.fromEntries(ids.map((id) => [id, true]))
}

function cell<T extends JSONValue>(
  label: string,
  initial: T,
  isValue: (value: JSONValue) => value is T,
): Schema<T, { get(): T; set(value: T): void; snapshot(): T }, "cell"> {
  const check = (value: JSONValue): T => {
    if (!isValue(value)) throw new TypeError(`Ungültiger Wert: ${label}`)
    return value
  }
  return {
    defaultValue: () => initial,
    create: (store, value) => store.cell.create(check(value)),
    bind(store, ref) {
      const get = () => check(store.cell.get(ref))
      return {
        get,
        snapshot: get,
        set: (value) => store.transact((write) => write.cell.set(ref, check(value))),
      }
    },
  }
}
