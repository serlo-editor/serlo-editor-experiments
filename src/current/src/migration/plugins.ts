import type { RichTextJSON } from "@editor/rich-text"
import { geogebraEmbedUrl, youtubeEmbedUrl } from "@editor/rich-text/media"

import type { ElementSnapshot } from "../blocks/arrangement/element.ts"
import { convertExercise, convertInteractive, convertInteractiveVideo } from "./exercises.ts"
import {
  absoluteUrl,
  childrenOf,
  convertText,
  heading,
  linkParagraph,
  orParagraph,
  paragraph,
  plainText,
  toTeX,
} from "./rich-text.ts"
import { get, items, readString, type ReportLoss, type Source } from "./source.ts"

export interface Context {
  readonly report: ReportLoss
  /** Keeps the ID of an old plugin where possible. */
  readonly createId: (source: Source) => string
}

/** Old documents nest exercises in content, new ones only allow them at the top level. */
export type Part =
  | { readonly kind: "node"; readonly node: RichTextJSON }
  | { readonly kind: "element"; readonly element: ElementSnapshot }
  /** Starts a new text element. */
  | { readonly kind: "separator" }

export function convertPlugin(source: Source, context: Context): Part[] {
  const state = get(source, "state")
  const { report } = context
  const plugin = readString(source, "plugin")
  switch (plugin) {
    case "rows":
      return items(state).flatMap((row) => convertPlugin(row, context))
    case "text":
      return toParts(convertText(state, report))
    case "image":
      return toParts(convertImage(state, report))
    case "imageGallery": {
      const images = items(get(state, "images")).map((image) =>
        convertImage(get(image, "imagePlugin", "state"), report),
      )
      // Only images that follow each other form a gallery, so their captions come after it.
      return toParts([
        ...images.flatMap((nodes) => nodes.slice(0, 1)),
        ...images.flatMap((nodes) => nodes.slice(1)),
      ])
    }
    case "multimedia":
    case "articleIntroduction":
      return convertChildren(state, ["explanation", "multimedia"], context)
    case "pageLayout":
      return convertChildren(state, ["column1", "column2"], context)
    case "type-generic-content":
      return convertChildren(state, ["content"], context)
    case "spoiler": {
      const richTitle = convertText(get(state, "richTitle", "state"), report)
      const title = readString(state, "title")
      return wrap(
        "spoiler",
        richTitle.length > 0 ? richTitle : [paragraph(plainText(title))],
        convertPlugin(get(state, "content"), context),
        source,
        context,
      )
    }
    case "box":
      return wrap(
        "box",
        convertText(get(state, "title", "state"), report),
        convertPlugin(get(state, "content"), context),
        source,
        context,
        { type: readString(state, "type") || "blank" },
      )
    case "serloTable":
      return toParts([convertTable(state, context)])
    case "equations":
      return toParts(convertEquations(state, report))
    case "highlight": {
      const language = readString(state, "language")
      const content = plainText(readString(state, "code"))
      return toParts([{ type: "codeBlock", attrs: { language }, content }])
    }
    case "geogebra": {
      const src = typeof state.value === "string" ? state.value : ""
      return toParts(convertEmbed("geogebra", src, geogebraEmbedUrl(src), source, report))
    }
    case "video": {
      const src = readString(state, "src")
      return toParts(convertEmbed("video", src, youtubeEmbedUrl(src), source, report))
    }
    case "audio":
      return toParts(convertEmbed("audio", readString(state, "src"), null, source, report))
    case "injection": {
      const src = typeof state.value === "string" ? state.value : ""
      return toParts(convertEmbed("injection", src, null, source, report))
    }
    case "article":
      return convertArticle(state, context)
    case "course":
      return [
        ...convertPlugin(get(state, "content"), context),
        ...items(get(state, "pages")).flatMap((page) => [
          ...toParts([heading(1, readString(page, "title"))]),
          ...convertPlugin(get(page, "content"), context),
        ]),
      ]
    case "exercise":
      return convertExercise(source, context)
    case "exerciseGroup":
      return convertExerciseGroup(state, context)
    case "scMcExercise":
    case "inputExercise":
    case "textAreaExercise":
    case "blanksExercise":
    case "dropzoneImage":
      return convertInteractive(source, [], context)
    case "interactiveVideo":
      return convertInteractiveVideo(source, context)
    case "":
      // Optional children are missing altogether.
      if (source.value !== undefined && source.value !== null) report(source, "Not a plugin.")
      return []
    default:
      report(source, `Plugin "${plugin}" is not supported.`)
      return []
  }
}

export function toParts(nodes: readonly RichTextJSON[]): Part[] {
  return nodes.map((node) => ({ kind: "node", node }))
}

function convertChildren(state: Source, keys: readonly string[], context: Context): Part[] {
  return keys.flatMap((key) => convertPlugin(get(state, key), context))
}

/** Puts content into a spoiler or box, unless it contains exercises. */
export function wrap(
  type: "box" | "spoiler",
  title: readonly RichTextJSON[],
  parts: readonly Part[],
  source: Source,
  { report }: Pick<Context, "report">,
  attrs?: { type: string },
): Part[] {
  const titleContent = title.flatMap(childrenOf)
  if (parts.some(({ kind }) => kind === "element")) {
    report(source, `Exercises in a ${type}: its content is no longer wrapped.`)
    const titleNode = { type: "heading", attrs: { level: 3 }, content: titleContent }
    return [...toParts(titleContent.length > 0 ? [titleNode] : []), ...parts]
  }
  const nodes = parts.flatMap((part) => (part.kind === "node" ? [part.node] : []))
  return toParts([
    {
      type,
      ...(attrs && { attrs }),
      content: [
        { type: `${type}Title`, content: titleContent },
        { type: `${type}Content`, content: orParagraph(nodes) },
      ],
    },
  ])
}

function convertImage(state: Source, report: ReportLoss): RichTextJSON[] {
  const src = readString(state, "src")
  const caption = convertText(get(state, "caption", "state"), report)
  if (src === "") return caption
  for (const [key, message] of [
    ["alt", "Alternative text of an image."],
    ["imageSource", "Source of an image."],
    ["licence", "License of an image."],
  ] as const) {
    if (readString(state, key).trim() !== "") report(get(state, key), message)
  }
  if (readString(state, "link", "href") !== "") report(get(state, "link"), "Link of an image.")
  return [{ type: "image", attrs: { src } }, ...caption]
}

/** Keeps what cannot be embedded as a link. */
function convertEmbed(
  type: string,
  src: string,
  embedUrl: string | null,
  source: Source,
  report: ReportLoss,
): RichTextJSON[] {
  if (src.trim() === "") return []
  if (embedUrl !== null) return [{ type, attrs: { src } }]
  const href = absoluteUrl(src)
  report(source, href === null ? `Invalid ${type} link.` : `Embedded ${type} became a link.`)
  return [href === null ? paragraph(plainText(src)) : linkParagraph(href, href)]
}

function convertTable(state: Source, context: Context): RichTextJSON {
  const tableType = readString(state, "tableType")
  const headerRow = tableType !== "OnlyRowHeader"
  const headerColumn = tableType !== "OnlyColumnHeader" && tableType !== ""
  return {
    type: "table",
    content: items(get(state, "rows")).map((row, rowIndex) => ({
      type: "tableRow",
      content: items(get(row, "columns")).map((column, columnIndex) => {
        const isHeader = (headerRow && rowIndex === 0) || (headerColumn && columnIndex === 0)
        const parts = convertPlugin(get(column, "content"), context)
        return {
          type: isHeader ? "tableHeaderCell" : "tableCell",
          content: orParagraph(onlyNodes(parts, column, context)),
        }
      }),
    })),
  }
}

/** For places that cannot hold exercises. */
export function onlyNodes(
  parts: readonly Part[],
  source: Source,
  { report }: Pick<Context, "report">,
): RichTextJSON[] {
  return parts.flatMap((part) => {
    if (part.kind === "node") return [part.node]
    if (part.kind === "element") report(source, `Nested element "${part.element.type}".`)
    return []
  })
}

const signs: Readonly<Record<string, string>> = {
  "almost-equal-to": "≈",
  equals: "=",
  estimates: "≙",
  "greater-than": ">",
  "greater-than-or-equal": "≥",
  "less-than": "<",
  "less-than-or-equal": "≤",
  "not-equal-to": "≠",
}

function convertEquations(state: Source, report: ReportLoss): RichTextJSON[] {
  // Transformations of a term never showed the left side, operations and first explanation.
  const isTerm = readString(state, "transformationTarget") === "term"
  if (isTerm) report(state, "The first line of a term transformation starts with a sign now.")
  const steps = items(get(state, "steps"))
  // An old explanation belongs to the arrow after its step, a new note to the one before.
  const note = (step: Source | undefined) => {
    if (!step) return ""
    const explanation = get(step, "explanation", "state")
    return toTeX(convertText(explanation, report), explanation, report)
  }
  const chain: RichTextJSON = {
    type: "equationChain",
    attrs: {
      steps: steps.map((step, index) => ({
        left: isTerm ? "" : readString(step, "left"),
        sign: signs[readString(step, "sign")] ?? "=",
        right: readString(step, "right"),
        operation: isTerm ? "" : readString(step, "transform"),
        note: note(steps[index - 1]),
      })),
    },
  }
  const last = steps.at(-1)
  return [
    ...(isTerm ? [] : convertText(get(state, "firstExplanation", "state"), report)),
    ...(last ? [chain, ...convertText(get(last, "explanation", "state"), report)] : []),
  ]
}

function convertExerciseGroup(state: Source, context: Context): Part[] {
  const separator: Part = { kind: "separator" }
  const intermediateTasks = items(get(state, "intermediateTasks"))
  return [
    ...convertPlugin(get(state, "content"), context),
    ...items(get(state, "exercises")).flatMap((exercise, index) => [
      separator,
      ...convertPlugin(exercise, context),
      ...intermediateTasks
        .filter((task) => get(task, "afterIndex").value === index)
        .flatMap((task) => [separator, ...convertPlugin(get(task, "content"), context)]),
    ]),
    separator,
  ]
}

function convertArticle(state: Source, context: Context): Part[] {
  const related = get(state, "relatedContent")
  const exercises = items(get(state, "exercises")).flatMap((item) => convertPlugin(item, context))
  const folder = convertReference(get(state, "exerciseFolder"), "id", context)
  const furtherReading = ["articles", "courses", "videos"].flatMap((key) =>
    items(get(related, key)).flatMap((item) => convertReference(item, "id", context)),
  )
  const sources = items(get(state, "sources")).flatMap((item) =>
    convertReference(item, "href", context),
  )
  return [
    ...convertChildren(state, ["introduction", "content"], context),
    ...section("Übungsaufgaben", [...exercises, ...folder]),
    ...section("Weiterlesen", furtherReading),
    ...section("Quellen", sources),
  ]
}

function section(title: string, parts: readonly Part[]): Part[] {
  return parts.length === 0 ? [] : [...toParts([heading(1, title)]), ...parts]
}

export function convertReference(
  source: Source,
  key: "id" | "href",
  { report }: Pick<Context, "report">,
): Part[] {
  const target = readString(source, key)
  const title = readString(source, "title").trim()
  if (target === "") return toParts(title === "" ? [] : [paragraph(plainText(title))])
  const href = absoluteUrl(target)
  if (href !== null) return toParts([linkParagraph(href, title || href)])
  report(source, "Invalid link.")
  return toParts([paragraph(plainText(title || target))])
}
