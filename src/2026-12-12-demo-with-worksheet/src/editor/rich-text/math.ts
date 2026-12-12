import "mathlive"
import type { MathfieldElement } from "mathlive"
import {
  defineCommands,
  defineNodeSpec,
  defineNodeView,
  type Extension,
  union,
} from "prosekit/core"
import { defineInputRule } from "prosekit/extensions/input-rule"
import { InputRule } from "prosekit/pm/inputrules"
import type { Node as ProseMirrorNode } from "prosekit/pm/model"
import { type Command, type EditorState, NodeSelection, TextSelection } from "prosekit/pm/state"
import type { EditorView } from "prosekit/pm/view"
import temml from "temml"

import { createIcon, type IconName } from "./icons.ts"

/**
 * Formulas stored as TeX, edited visually with MathLive or as TeX source. They sit in the
 * text, `display` ones on a line of their own.
 */
export function defineMath(): Extension {
  return union(
    defineNodeSpec({
      name: "math",
      group: "inline",
      inline: true,
      atom: true,
      selectable: true,
      attrs: { latex: { default: "" }, display: { default: false } },
      toDOM: (node) => [
        "span",
        {
          class: "math",
          "data-latex": String(node.attrs.latex),
          ...(node.attrs.display ? { "data-display": "true" } : {}),
        },
      ],
      parseDOM: [
        {
          tag: "span.math",
          getAttrs: (element) =>
            typeof element === "string"
              ? null
              : { latex: element.dataset.latex ?? "", display: element.dataset.display === "true" },
        },
      ],
    }),
    defineNodeView({ name: "math", constructor: createMathView }),
    // `$x^2$` and `$$x^2$$` become formulas, as in most TeX-aware editors
    defineInputRule(new InputRule(/(?<!\$)\$([^$\s](?:[^$]*[^$\s])?)\$$/, insertTyped(false))),
    defineInputRule(new InputRule(/\$\$([^$]+)\$\$$/, insertTyped(true))),
    defineCommands({ toggleMath: () => toggleMath }),
  )
}

/** Typesets TeX into an element as MathML; shows the source when it does not parse. */
export function renderMath(text: string, element: HTMLElement, displayMode: boolean) {
  if (!text.trim()) {
    element.textContent = displayMode ? "Formel" : "ƒ"
    element.classList.add("math-empty")
    return
  }
  element.classList.remove("math-empty")
  temml.render(text, element, { displayMode, throwOnError: false })
}

function insertTyped(display: boolean) {
  return (state: EditorState, match: RegExpMatchArray, start: number, end: number) => {
    const type = state.schema.nodes.math
    return type ? state.tr.replaceWith(start, end, type.create({ latex: match[1], display })) : null
  }
}

/**
 * Turns a selected formula back into its TeX as text. Otherwise turns the selected text into
 * a formula, or starts an empty one, and focuses it.
 */
const toggleMath: Command = (state, dispatch) => {
  const type = state.schema.nodes.math
  if (!type) return false
  const { selection } = state
  if (selection instanceof NodeSelection && selection.node.type === type) {
    const latex = String(selection.node.attrs.latex)
    const tr = latex
      ? state.tr.replaceSelectionWith(state.schema.text(latex), false)
      : state.tr.deleteSelection()
    if (latex)
      tr.setSelection(TextSelection.create(tr.doc, selection.from, selection.from + latex.length))
    dispatch?.(tr.scrollIntoView())
    return true
  }
  const { from, to } = selection
  const node = type.create({ latex: state.doc.textBetween(from, to) })
  if (dispatch) {
    const tr = state.tr.replaceSelectionWith(node)
    dispatch(tr.setSelection(NodeSelection.create(tr.doc, from)).scrollIntoView())
  }
  return true
}

declare global {
  // registered by importing `mathlive` in browsers; its fonts come from `mathlive/fonts.css`
  interface HTMLElementTagNameMap {
    "math-field": MathfieldElement
  }
}

/**
 * A MathLive field, its TeX source and a small bar of actions shown while it is focused.
 * Every change is written back to the node, leaving the field moves the cursor next to it.
 */
function createMathView(
  initialNode: ProseMirrorNode,
  view: EditorView,
  getPos: () => number | undefined,
) {
  let node = initialNode
  const latex = () => String(node.attrs.latex)
  const isDisplay = () => node.attrs.display === true

  const dom = document.createElement("span")
  dom.className = "math-node"
  dom.contentEditable = "false"
  const field = document.createElement("math-field")
  field.className = "math-node__field"
  field.value = latex()
  trimMenu(field)
  const source = document.createElement("input")
  source.className = "math-node__source"
  source.value = latex()
  source.spellcheck = false
  source.placeholder = "TeX"
  source.setAttribute("aria-label", "Formel als TeX")
  source.hidden = true

  const actions = document.createElement("span")
  actions.className = "math-node__actions"
  const keyboard = actionButton("keyboard", "Bildschirmtastatur")
  const menu = actionButton("ellipsis", "Weitere Befehle")
  const tex = actionButton("code", "Als TeX bearbeiten")
  const display = actionButton("alignCenter", "In eigener Zeile")
  actions.append(keyboard, tex, display, menu)
  dom.append(field, source, actions)

  const isTex = () => !source.hidden
  const editor = () => (isTex() ? source : field)
  const render = () => {
    dom.classList.toggle("math-node--display", isDisplay())
    field.defaultMode = isDisplay() ? "math" : "inline-math"
    display.setAttribute("aria-pressed", String(isDisplay()))
    tex.setAttribute("aria-pressed", String(isTex()))
    keyboard.hidden = isTex()
    menu.hidden = isTex()
    // only text from elsewhere (undo, collaborators) replaces what is being typed
    if (field.value !== latex()) field.value = latex()
    if (source.value !== latex()) source.value = latex()
  }
  render()

  const setAttrs = (attrs: Record<string, unknown>) => {
    const pos = getPos()
    if (pos === undefined) return
    view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, ...attrs }))
  }
  const write = (value: string) => value !== latex() && setAttrs({ latex: value })
  field.addEventListener("input", () => write(field.value))
  source.addEventListener("input", () => write(source.value))

  // the toolbar shows a formula as active while it is being edited
  dom.addEventListener("focusin", () => {
    const pos = getPos()
    const { selection } = view.state
    if (pos === undefined || (selection instanceof NodeSelection && selection.from === pos)) return
    view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, pos)))
  })

  const leave = (direction: "forward" | "backward") => {
    const pos = getPos()
    if (pos === undefined) return
    const target = direction === "forward" ? pos + node.nodeSize : pos
    view.focus()
    view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, target)))
  }
  const remove = () => {
    const pos = getPos()
    if (pos === undefined) return
    view.focus()
    view.dispatch(view.state.tr.delete(pos, pos + node.nodeSize))
  }
  field.addEventListener("move-out", (event) => {
    const { direction } = event.detail
    if (direction === "upward" || direction === "downward") return
    event.preventDefault()
    leave(direction)
  })
  // MathLive keeps Escape for its own menus, Enter has no meaning inside a formula
  field.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault()
      leave("forward")
    } else if (event.key === "Backspace" && !field.value) {
      event.preventDefault()
      remove()
    }
  })
  source.addEventListener("keydown", (event) => {
    const atStart = source.selectionStart === 0 && source.selectionEnd === 0
    const atEnd = source.selectionStart === source.value.length
    if (event.key === "Enter" || event.key === "Escape" || (event.key === "ArrowRight" && atEnd)) {
      event.preventDefault()
      leave("forward")
    } else if (event.key === "ArrowLeft" && atStart) {
      event.preventDefault()
      leave("backward")
    }
  })

  // a block formula is wider than its field, clicking beside the field still edits it
  dom.addEventListener("mousedown", (event) => {
    if (event.target !== dom) return
    event.preventDefault()
    editor().focus()
  })
  // buttons keep the focus where it is, so the field stays open while they are used
  actions.addEventListener("mousedown", (event) => event.preventDefault())
  keyboard.addEventListener("click", () => field.executeCommand("toggleVirtualKeyboard"))
  menu.addEventListener("click", () => {
    const { left, bottom } = menu.getBoundingClientRect()
    field.showMenu({
      location: { x: left, y: bottom },
      modifiers: { alt: false, control: false, shift: false, meta: false },
    })
  })
  tex.addEventListener("click", () => {
    source.hidden = isTex()
    field.hidden = !source.hidden
    render()
    // a MathLive field that was hidden only takes focus after it is laid out again
    requestAnimationFrame(() => editor().focus())
  })
  display.addEventListener("click", () => {
    setAttrs({ display: !isDisplay() })
    editor().focus()
  })

  return {
    dom,
    update(next: ProseMirrorNode) {
      if (next.type !== node.type) return false
      node = next
      render()
      return true
    },
    // arriving by arrow key or insertion selects the node, which hands over to its field
    selectNode: () => {
      dom.classList.add("math-node--selected")
      if (view.hasFocus() && !dom.contains(document.activeElement)) editor().focus()
    },
    deselectNode: () => dom.classList.remove("math-node--selected"),
    stopEvent: (event: Event) => event.target instanceof Node && dom.contains(event.target),
    ignoreMutation: () => true,
  }
}

/** Drops MathLive menu entries whose TeX the preview does not render, or that the TeX toggle covers. */
export function trimMenu(field: MathfieldElement) {
  // MathLive only hands out its menu once the field is in the document
  field.addEventListener("mount", () => {
    field.menuItems = field.menuItems.filter(
      (item) => !("id" in item && item.id && hiddenMenuItems.has(item.id)),
    )
  })
}

const hiddenMenuItems = new Set(["color", "background-color", "variant", "mode"])

export function actionButton(icon: IconName, label: string) {
  const button = document.createElement("button")
  button.type = "button"
  button.className = "math-node__action"
  button.title = label
  button.setAttribute("aria-label", label)
  button.append(createIcon(icon))
  return button
}
