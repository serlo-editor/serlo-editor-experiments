import c from "highlight.js/lib/languages/c"
import java from "highlight.js/lib/languages/java"
import javascript from "highlight.js/lib/languages/javascript"
import python from "highlight.js/lib/languages/python"
import xml from "highlight.js/lib/languages/xml"
import { createLowlight } from "lowlight"
import { defineNodeView, type Extension, union } from "prosekit/core"
import {
  defineCodeBlock as defineBaseCodeBlock,
  defineCodeBlockHighlight,
} from "prosekit/extensions/code-block"
import { Decoration } from "prosekit/pm/view"

/** Languages authors can choose; plain text is the default of new code blocks. */
const languages = [
  { value: "", label: "Text" },
  { value: "c", label: "C" },
  { value: "javascript", label: "JavaScript" },
  { value: "jsx", label: "JSX" },
  { value: "markup", label: "Markup" },
  { value: "java", label: "Java" },
  { value: "python", label: "Python" },
]

/** Other names used after typing ``` or in pasted code. */
const languageAliases = new Map([
  ["js", "javascript"],
  ["html", "markup"],
  ["xml", "markup"],
  ["py", "python"],
])

// the JavaScript grammar covers JSX and registers it as an alias
const lowlight = createLowlight({ c, java, javascript, python, xml })
lowlight.registerAlias({ xml: "markup" })

/** A code block with syntax highlighting; the editor shows a language picker on it. */
export function defineCodeBlock(): Extension {
  return union(
    defineBaseCodeBlock(),
    defineCodeBlockHighlight({
      parser: ({ content, language = "", pos }) => {
        let end = pos + 1
        return highlightCode(content, language).flatMap(({ text, className }) => {
          const start = end
          end += text.length
          return className ? [Decoration.inline(start, end, { class: className })] : []
        })
      },
    }),
    defineLanguagePicker(),
  )
}

/** Highlights a serialized code block. */
export function renderCodeBlock(pre: HTMLElement) {
  const code = pre.querySelector("code")
  if (!code) return
  const tokens = highlightCode(code.textContent ?? "", pre.dataset.language ?? "")
  code.replaceChildren(
    ...tokens.map(({ text, className }) => {
      if (!className) return text
      const span = document.createElement("span")
      span.className = className
      span.textContent = text
      return span
    }),
  )
}

interface Token {
  text: string
  className: string
}

function highlightCode(code: string, language: string): Token[] {
  const name = resolveLanguage(language)
  return name ? flatten(lowlight.highlight(name, code).children) : [{ text: code, className: "" }]
}

type SyntaxNode = ReturnType<typeof lowlight.highlight>["children"][number]

/** Nested tokens become a flat list, each with the classes of all its ancestors. */
function flatten(nodes: SyntaxNode[], className = ""): Token[] {
  return nodes.flatMap((node) => {
    if (node.type === "text") return [{ text: node.value, className }]
    if (node.type !== "element") return []
    const ownClasses = [node.properties.className ?? []].flat().join(" ")
    return flatten(node.children, `${className} ${ownClasses}`.trim())
  })
}

/** Unknown languages count as plain text. */
function resolveLanguage(language: string) {
  const name = language.toLowerCase()
  const value = languageAliases.get(name) ?? name
  return languages.some((language) => language.value === value) ? value : ""
}

function defineLanguagePicker(): Extension {
  return defineNodeView({
    name: "codeBlock",
    constructor: (node, view, getPos) => {
      const dom = document.createElement("div")
      dom.className = "code-block"
      const select = document.createElement("select")
      select.className = "code-block__language"
      select.contentEditable = "false"
      select.setAttribute("aria-label", "Programmiersprache")
      for (const { value, label } of languages) {
        const option = document.createElement("option")
        option.value = value
        option.textContent = label
        select.append(option)
      }
      select.value = resolveLanguage(String(node.attrs.language))
      select.addEventListener("change", () => {
        const pos = getPos()
        if (pos === undefined) return
        view.dispatch(view.state.tr.setNodeAttribute(pos, "language", select.value))
      })
      const pre = document.createElement("pre")
      const contentDOM = document.createElement("code")
      pre.append(contentDOM)
      dom.append(select, pre)

      return {
        dom,
        contentDOM,
        update(next) {
          if (next.type !== node.type) return false
          select.value = resolveLanguage(String(next.attrs.language))
          return true
        },
        stopEvent: (event) => event.target === select,
        ignoreMutation: (mutation) =>
          mutation.type !== "selection" && select.contains(mutation.target),
      }
    },
  })
}
