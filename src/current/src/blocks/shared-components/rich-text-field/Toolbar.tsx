import {
  BetweenHorizontalEnd,
  BetweenVerticalEnd,
  Bold,
  ChevronDown,
  ChevronsDownUp,
  Code,
  Equal,
  Heading1,
  Heading2,
  Image,
  Italic,
  Link,
  List,
  ListOrdered,
  type LucideIcon,
  Shapes,
  Sigma,
  SquareCode,
  SquareChartGantt,
  Table,
  TextCursorInput,
  Trash2,
  Video,
} from "lucide-react"
import type { CommandAction, MarkAction, NodeAction } from "prosekit/core"
import type { EditorState } from "prosekit/pm/state"
import { useEditor as useProseKitEditor } from "prosekit/react"
import { useId, useRef } from "react"

import styles from "./RichTextField.module.css"

const tableActions = [
  { label: "Zeile darunter einfügen", Icon: BetweenHorizontalEnd, command: "addTableRowBelow" },
  { label: "Spalte rechts einfügen", Icon: BetweenVerticalEnd, command: "addTableColumnAfter" },
  { label: "Zeile löschen", Icon: Trash2, command: "deleteTableRow" },
  { label: "Spalte löschen", Icon: Trash2, command: "deleteTableColumn" },
  { label: "Tabelle löschen", Icon: Trash2, command: "deleteTable" },
]

/** Each field only shows the tools its schema supports. */
export function Toolbar({ onEditLink }: { onEditLink: () => void }) {
  const editor: ToolbarEditor = useProseKitEditor({ update: true })
  const { marks, nodes, commands, mounted } = editor

  return (
    <div className={styles.toolbar} role="toolbar" aria-label="Formatierung">
      <div className={styles.toolGroup}>
        {tool("Fett", Bold, marks.bold, commands.toggleBold)}
        {tool("Kursiv", Italic, marks.italic, commands.toggleItalic)}
        {tool("Inline-Code", Code, marks.code, commands.toggleCode)}
        {marks.link && (
          <ToolButton
            label="Link"
            Icon={Link}
            pressed={marks.link.isActive()}
            disabled={!mounted || !allowsLink(editor.state)}
            onClick={onEditLink}
          />
        )}
      </div>
      <div className={styles.toolGroup}>
        {tool("Überschrift 1", Heading1, nodes.heading, commands.toggleHeading, { level: 1 })}
        {tool("Überschrift 2", Heading2, nodes.heading, commands.toggleHeading, { level: 2 })}
      </div>
      <div className={styles.toolGroup}>
        {tool("Nummerierte Liste", ListOrdered, nodes.list, commands.toggleList, {
          kind: "ordered",
        })}
        {tool("Aufzählung", List, nodes.list, commands.toggleList, { kind: "bullet" })}
      </div>
      <div className={styles.toolGroup}>
        {tool("Spoiler", ChevronsDownUp, nodes.spoiler, commands.toggleSpoiler)}
        {tool("Box", SquareChartGantt, nodes.box, commands.toggleBox)}
      </div>
      <div className={styles.toolGroup}>
        {tool("Code-Block", SquareCode, nodes.codeBlock, commands.toggleCodeBlock)}
        {tool("Formel", Sigma, nodes.math, commands.toggleMath)}
        {insertTool("Termumformung", Equal, commands.insertEquationChain)}
        {insertTool("Bild", Image, commands.insertImageCard)}
        {insertTool("YouTube-Video", Video, commands.insertVideoCard)}
        {insertTool("GeoGebra", Shapes, commands.insertGeogebraCard)}
        {insertTool("Tabelle", Table, commands.insertTable, { row: 3, col: 2, header: true })}
      </div>
      {mounted && nodes.table?.isActive() && <TableMenu commands={commands} />}
      {tool("Lücke", null, marks.gap, commands.toggleGap)}
    </div>
  )

  function tool(
    label: string,
    Icon: LucideIcon | null,
    action: MarkAction | NodeAction | undefined,
    command: CommandAction | undefined,
    attrs?: Record<string, unknown>,
  ) {
    return action && insertTool(label, Icon, command, attrs, action.isActive(attrs))
  }

  /** Without `pressed`, the button inserts something instead of toggling it. */
  function insertTool(
    label: string,
    Icon: LucideIcon | null,
    command: CommandAction | undefined,
    attrs?: Record<string, unknown>,
    pressed?: boolean,
  ) {
    return (
      command && (
        <ToolButton
          label={label}
          Icon={Icon}
          pressed={pressed}
          disabled={!mounted || !command.canExec(attrs)}
          onClick={() => command(attrs)}
        />
      )
    )
  }
}

/** The few tools of single-line answers, which have no toolbar. */
export function InlineTools() {
  const editor: ToolbarEditor = useProseKitEditor({ update: true })
  const { marks, nodes, commands, mounted } = editor

  return (
    <>
      {tool("Inline-Code", Code, marks.code, commands.toggleCode)}
      {tool("Formel", Sigma, nodes.math, commands.toggleMath)}
    </>
  )

  function tool(
    label: string,
    Icon: LucideIcon,
    action: MarkAction | NodeAction | undefined,
    command: CommandAction | undefined,
  ) {
    return (
      action &&
      command && (
        <ToolButton
          label={label}
          Icon={Icon}
          pressed={action.isActive()}
          disabled={!mounted || !command.canExec()}
          onClick={() => {
            // a new formula only takes the focus from a focused editor, which keyboard users left
            editor.focus()
            command()
          }}
        />
      )
    )
  }
}

function ToolButton({
  label,
  Icon,
  pressed,
  disabled,
  onClick,
}: {
  label: string
  Icon: LucideIcon | null
  pressed: boolean | undefined
  disabled: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={Icon ? undefined : styles.gapButton}
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {Icon ? (
        <Icon size={16} aria-hidden="true" />
      ) : (
        <>
          <TextCursorInput size={16} aria-hidden="true" />
          {label}
        </>
      )}
    </button>
  )
}

function TableMenu({ commands }: { commands: ToolbarEditor["commands"] }) {
  const id = useId()
  const menu = useRef<HTMLDivElement>(null)
  const anchor = `--table-menu-${id.replaceAll(":", "")}`

  return (
    <>
      <button
        type="button"
        className={styles.tableMenuButton}
        title="Tabelle bearbeiten"
        aria-label="Tabelle bearbeiten"
        popoverTarget={id}
        style={{ anchorName: anchor }}
        onMouseDown={(event) => event.preventDefault()}
      >
        <Table size={16} aria-hidden="true" />
        <ChevronDown size={12} aria-hidden="true" />
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        className={styles.tableMenu}
        role="group"
        aria-label="Tabelle bearbeiten"
        style={{ positionAnchor: anchor }}
      >
        {tableActions.map(({ label, Icon, command }) => (
          <button
            key={command}
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              menu.current?.hidePopover()
              commands[command]?.()
            }}
          >
            <Icon size={16} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </>
  )
}

/** Without a selection, a link text is inserted, which code blocks and block media do not allow. */
function allowsLink({ selection, schema }: EditorState) {
  const { parent } = selection.$from
  const { link } = schema.marks
  return !selection.empty || (parent.inlineContent && !!link && parent.type.allowsMarkType(link))
}

// ProseKit cannot infer which extensions a field's runtime schema enables.
interface ToolbarEditor {
  marks: Partial<Record<string, MarkAction>>
  nodes: Partial<Record<string, NodeAction>>
  commands: Partial<Record<string, CommandAction>>
  mounted: boolean
  focus: () => void
  state: EditorState
}
