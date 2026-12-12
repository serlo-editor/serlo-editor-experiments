import "mathlive"
import type { MathfieldElement } from "mathlive"
import {
  defineCommands,
  defineNodeSpec,
  defineNodeView,
  type Extension,
  union,
} from "prosekit/core"
import type { Node as ProseMirrorNode } from "prosekit/pm/model"
import { type Command, NodeSelection, TextSelection } from "prosekit/pm/state"
import type { EditorView } from "prosekit/pm/view"

import { actionButton, renderMath, trimMenu } from "./math.ts"

/** One line of a chain of equivalent equations, each part stored as TeX. */
export interface EquationStep {
  readonly left: string
  /** how the sides relate, "=" in most steps */
  readonly sign: Relation
  readonly right: string
  /** what is done to both sides next, shown after a bar */
  readonly operation: string
  /** remark on the arrow leading to this step, unused on the first one */
  readonly note: string
}

/** the parts written in TeX */
type Part = "left" | "right" | "operation" | "note"

const relations = ["≈", "=", "≙", ">", "≥", "<", "≤", "≠"] as const
type Relation = (typeof relations)[number]

const emptyStep: EquationStep = { left: "", sign: "=", right: "", operation: "", note: "" }

/**
 * Equation transformations ("Termumformungen"): equations below each other, aligned at the
 * equals sign, joined by arrows. Each part is its own one-line MathLive field, so nobody has
 * to edit a multi-row TeX environment.
 */
export function defineEquationChain(): Extension {
  return union(
    defineNodeSpec({
      name: "equationChain",
      group: "block",
      atom: true,
      selectable: true,
      attrs: { steps: { default: [emptyStep] } },
      toDOM: (node) => [
        "div",
        { class: "equation-chain", "data-steps": JSON.stringify(readSteps(node.attrs.steps)) },
      ],
      parseDOM: [
        {
          tag: "div.equation-chain",
          getAttrs: (element) =>
            typeof element === "string"
              ? null
              : { steps: readSteps(parseJSON(element.dataset.steps)) },
        },
      ],
    }),
    defineNodeView({ name: "equationChain", constructor: createEquationChainView }),
    defineCommands({ insertEquationChain: () => insertEquationChain }),
  )
}

/** Typesets a serialized chain for learners, in the same grid the editor uses. */
export function renderEquationChain(element: HTMLElement) {
  const steps = readSteps(parseJSON(element.dataset.steps))
  element.replaceChildren(
    ...layoutSteps(
      steps,
      (index, part) => {
        const latex = steps[index]?.[part] ?? ""
        if (!latex.trim()) return null
        const span = document.createElement("span")
        renderMath(latex, span, false)
        return span
      },
      (index) => steps[index]?.sign ?? "=",
    ),
  )
}

/**
 * Grid children in reading order: the arrow row leading to a step, then the step itself.
 * `cell` is called in that order too.
 */
function layoutSteps(
  steps: readonly EquationStep[],
  cell: (index: number, part: Part) => HTMLElement | null,
  sign: (index: number) => HTMLElement | string,
): HTMLElement[] {
  return steps.flatMap((_, index) => [
    ...(index > 0
      ? [
          element("equation-chain__arrow", "↓"),
          element("equation-chain__note", cell(index, "note")),
        ]
      : []),
    element("equation-chain__left", cell(index, "left")),
    element("equation-chain__sign", sign(index)),
    element("equation-chain__right", cell(index, "right")),
    element("equation-chain__operation", cell(index, "operation")),
  ])
}

function element(className: string, content: HTMLElement | string | null) {
  const div = document.createElement("div")
  div.className = className
  if (content !== null) div.append(content)
  return div
}

const insertEquationChain: Command = (state, dispatch) => {
  const type = state.schema.nodes.equationChain
  if (!type) return false
  if (!dispatch) return true
  const node = type.create()
  const tr = state.tr.replaceSelectionWith(node)
  let pos = -1
  tr.doc.descendants((child, childPos) => {
    if (child === node) pos = childPos
    return pos < 0
  })
  if (pos < 0) return false
  // a chain at the end leaves no line to continue writing on, so add one
  const paragraph = state.schema.nodes.paragraph
  if (paragraph && !tr.doc.resolve(pos + node.nodeSize).nodeAfter) {
    tr.insert(pos + node.nodeSize, paragraph.create())
  }
  // selecting the node hands the focus to its first field
  dispatch(tr.setSelection(NodeSelection.create(tr.doc, pos)).scrollIntoView())
  return true
}

interface Cell {
  index: number
  part: Part
  field: MathfieldElement
  source: HTMLInputElement
}

/**
 * Like a formula, with the same action bar: it acts on the field focused last, and the TeX
 * toggle switches every part of the chain to its source at once.
 */
function createEquationChainView(
  initialNode: ProseMirrorNode,
  view: EditorView,
  getPos: () => number | undefined,
) {
  let node = initialNode
  const steps = () => readSteps(node.attrs.steps)

  const dom = document.createElement("div")
  dom.className = "equation-chain equation-chain-node"
  dom.contentEditable = "false"

  const actions = document.createElement("span")
  actions.className = "math-node__actions"
  const keyboard = actionButton("keyboard", "Bildschirmtastatur")
  const menu = actionButton("ellipsis", "Weitere Befehle")
  const tex = actionButton("code", "Als TeX bearbeiten")
  const addLine = actionButton("plus", "Neue Zeile (Enter)")
  actions.append(addLine, keyboard, tex, menu)

  let isTex = false
  let cells: Cell[] = []
  let signs: HTMLSelectElement[] = []
  let active: Cell | undefined
  const cellAt = (index: number, part: Part) =>
    cells.find((cell) => cell.index === index && cell.part === part)
  const editor = (cell: Cell) => (isTex ? cell.source : cell.field)

  const rebuild = () => {
    cells = []
    signs = []
    dom.replaceChildren(
      ...layoutSteps(
        steps(),
        (index, part) => {
          const cell = createCell(index, part)
          cells.push(cell)
          const wrapper = document.createElement("span")
          wrapper.append(cell.field, cell.source)
          return wrapper
        },
        (index) => {
          const select = createSignSelect(index)
          signs.push(select)
          return select
        },
      ),
      actions,
    )
    active = undefined
    render()
  }
  // only text from elsewhere (undo, collaborators) replaces what is being typed
  const render = () => {
    const current = steps()
    for (const { index, part, field, source } of cells) {
      const value = current[index]?.[part] ?? ""
      if (field.value !== value) field.value = value
      if (source.value !== value) source.value = value
      field.classList.toggle("equation-chain__field--empty", !value)
      field.hidden = isTex
      source.hidden = !isTex
    }
    signs.forEach((select, index) => (select.value = current[index]?.sign ?? "="))
    tex.setAttribute("aria-pressed", String(isTex))
    keyboard.hidden = isTex
    menu.hidden = isTex
  }

  const setSteps = (next: EquationStep[], focus?: { index: number; part: Part }) => {
    const pos = getPos()
    if (pos === undefined) return
    view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, steps: next }))
    // new fields only take focus once MathLive has mounted them
    if (focus) requestAnimationFrame(() => focusCell(cellAt(focus.index, focus.part), "forward"))
  }
  const write = (index: number, change: Partial<EquationStep>) => {
    const current = steps()
    const step = current[index]
    if (!step || Object.entries(change).every(([key, value]) => Reflect.get(step, key) === value))
      return
    setSteps(current.map((other, i) => (i === index ? { ...other, ...change } : other)))
  }
  const focusCell = (cell: Cell | undefined, otherwise: "forward" | "backward") =>
    cell ? editor(cell).focus() : leave(otherwise)

  const leave = (direction: "forward" | "backward") => {
    const pos = getPos()
    if (pos === undefined) return
    const target = direction === "forward" ? pos + node.nodeSize : pos
    view.focus()
    view.dispatch(view.state.tr.setSelection(TextSelection.near(view.state.doc.resolve(target))))
  }
  const remove = () => {
    const pos = getPos()
    if (pos === undefined) return
    view.focus()
    view.dispatch(view.state.tr.delete(pos, pos + node.nodeSize))
  }

  function createCell(index: number, part: Part): Cell {
    const field = document.createElement("math-field")
    field.className = `equation-chain__field equation-chain__field--${part}`
    field.setAttribute("aria-label", partLabels[part])
    trimMenu(field)
    const source = document.createElement("input")
    source.className = "equation-chain__source"
    source.spellcheck = false
    source.setAttribute("aria-label", `${partLabels[part]} als TeX`)
    const cell = { index, part, field, source }

    field.addEventListener("input", () => {
      field.classList.toggle("equation-chain__field--empty", !field.value)
      write(index, { [part]: field.value })
    })
    source.addEventListener("input", () => write(index, { [part]: source.value }))
    const onFocus = () => (active = cell)
    const onKey = (event: KeyboardEvent) => onKeyDown(event, cell)
    field.addEventListener("focus", onFocus)
    source.addEventListener("focus", onFocus)
    // capturing runs before MathLive's own handling inside the field, so keys can be taken away
    field.addEventListener("keydown", onKey, { capture: true })
    source.addEventListener("keydown", onKey)
    field.addEventListener("move-out", (event) => {
      event.preventDefault()
      const { direction } = event.detail
      const position = cells.indexOf(cell)
      if (direction === "forward") focusCell(cells[position + 1], "forward")
      else if (direction === "backward") focusCell(cells[position - 1], "backward")
      else {
        const target = index + (direction === "downward" ? 1 : -1)
        focusCell(
          cellAt(target, part) ?? cellAt(target, "left"),
          direction === "downward" ? "forward" : "backward",
        )
      }
    })
    return cell
  }

  function createSignSelect(index: number) {
    const select = document.createElement("select")
    select.className = "equation-chain__sign-select"
    select.setAttribute("aria-label", "Relationszeichen")
    select.append(...relations.map((relation) => new Option(relation, relation)))
    select.addEventListener("change", () => write(index, { sign: readRelation(select.value) }))
    return select
  }

  function addStepAfter(index: number) {
    const current = steps()
    const step = current[index] ?? emptyStep
    // the next line usually rewrites this one, so it starts as a copy
    const next = { ...emptyStep, left: step.left, sign: step.sign, right: step.right }
    setSteps(current.toSpliced(index + 1, 0, next), { index: index + 1, part: "left" })
  }

  function onKeyDown(event: KeyboardEvent, { index, part }: Cell) {
    const take = () => {
      event.preventDefault()
      event.stopPropagation()
    }
    const current = steps()
    const step = current[index] ?? emptyStep
    if (event.key === "Enter") {
      take()
      addStepAfter(index)
    } else if (event.key === "Escape" && isTex) {
      take()
      leave("forward")
    } else if (!isTex && part === "left" && ["=", "<", ">"].includes(event.key)) {
      take()
      write(index, { sign: readRelation(event.key) })
      focusCell(cellAt(index, "right"), "forward")
    } else if (!isTex && event.key === "|" && part === "right") {
      take()
      focusCell(cellAt(index, "operation"), "forward")
    } else if (event.key === "Backspace" && !step[part] && isEmpty(step)) {
      take()
      if (current.length === 1) return remove()
      setSteps(
        current.toSpliced(index, 1),
        index > 0 ? { index: index - 1, part: "operation" } : { index: 0, part: "left" },
      )
    }
  }

  // the toolbar shows the chain as active while it is being edited
  dom.addEventListener("focusin", () => {
    const pos = getPos()
    const { selection } = view.state
    if (pos === undefined || (selection instanceof NodeSelection && selection.from === pos)) return
    view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, pos)))
  })

  // a click on the box but beside the fields edits the field closest to it
  dom.addEventListener("mousedown", (event) => {
    if (!(event.target instanceof Element)) return
    if (event.target.closest("math-field, input, select, .math-node__actions")) return
    event.preventDefault()
    const distance = (cell: Cell) => {
      const rect = editor(cell).getBoundingClientRect()
      const x = Math.max(rect.left - event.clientX, 0, event.clientX - rect.right)
      const y = Math.max(rect.top - event.clientY, 0, event.clientY - rect.bottom)
      return x * x + y * y
    }
    const closest = cells.reduce<Cell | undefined>(
      (best, cell) => (!best || distance(cell) < distance(best) ? cell : best),
      undefined,
    )
    if (closest) editor(closest).focus()
  })

  // buttons keep the focus where it is, so the field stays open while they are used
  actions.addEventListener("mousedown", (event) => event.preventDefault())
  const target = () => active ?? cells[0]
  addLine.addEventListener("click", () => addStepAfter(active?.index ?? steps().length - 1))
  keyboard.addEventListener("click", () => target()?.field.executeCommand("toggleVirtualKeyboard"))
  menu.addEventListener("click", () => {
    const { left, bottom } = menu.getBoundingClientRect()
    target()?.field.showMenu({
      location: { x: left, y: bottom },
      modifiers: { alt: false, control: false, shift: false, meta: false },
    })
  })
  tex.addEventListener("click", () => {
    isTex = !isTex
    render()
    // a MathLive field that was hidden only takes focus after it is laid out again
    requestAnimationFrame(() => focusCell(target(), "forward"))
  })

  rebuild()

  return {
    dom,
    update(next: ProseMirrorNode) {
      if (next.type !== node.type) return false
      const previousLength = steps().length
      node = next
      // shortcut: added or removed steps rebuild every field, which drops the focus of a
      // collaborator typing in the same chain; key fields by step if that matters
      if (steps().length !== previousLength) rebuild()
      else render()
      return true
    },
    // arriving by arrow key or insertion selects the node, which hands over to its first field
    selectNode: () => {
      dom.classList.add("equation-chain-node--selected")
      const first = cells[0]
      if (first && view.hasFocus() && !dom.contains(document.activeElement)) editor(first).focus()
    },
    deselectNode: () => dom.classList.remove("equation-chain-node--selected"),
    stopEvent: (event: Event) => event.target instanceof Node && dom.contains(event.target),
    ignoreMutation: () => true,
  }
}

const partLabels: Record<Part, string> = {
  left: "Linke Seite",
  right: "Rechte Seite",
  operation: "Umformung",
  note: "Notiz zum Schritt",
}

function isEmpty(step: EquationStep) {
  return !step.left && !step.right && !step.operation && !step.note
}

/** Steps come from stored or pasted documents, so anything malformed is read as empty. */
function readSteps(value: unknown): EquationStep[] {
  const steps = Array.isArray(value) ? value.map(readStep) : []
  return steps.length > 0 ? steps : [emptyStep]
}

function readStep(value: unknown): EquationStep {
  const record = typeof value === "object" && value !== null ? value : {}
  const text = (part: Part) => {
    const field: unknown = Reflect.get(record, part)
    return typeof field === "string" ? field : ""
  }
  return {
    left: text("left"),
    sign: readRelation(Reflect.get(record, "sign")),
    right: text("right"),
    operation: text("operation"),
    note: text("note"),
  }
}

function readRelation(value: unknown): Relation {
  return relations.find((relation) => relation === value) ?? "="
}

function parseJSON(text: string | undefined): unknown {
  try {
    return JSON.parse(text ?? "")
  } catch {
    return null
  }
}
