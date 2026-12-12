import { useContext } from "react"

import type { EditorSession } from "../editor"
import type { ContentHandle } from "../editor/content"
import { useStorage } from "../editor/use-storage"
import { DragAndDropBlanksPreview, FillInTheBlankPreview } from "./preview/blanks"
import { ChoicePreview } from "./preview/choice"
import { ImageDragAndDropPreview } from "./preview/image-drag-and-drop"
import { InteractiveVideoPreview, WorksheetVideoPreview } from "./preview/interactive-video"
import { PreviewRichText } from "./preview/shared"
import { FreeTextPreview, TextInputPreview } from "./preview/text"
import { WorksheetCheck, WorksheetPreview } from "./preview/worksheet"

export function Preview({ session }: { session: EditorSession }) {
  useStorage(session.store)
  return (
    <div className="learner-content" aria-label="Lernvorschau">
      {session.document.root.map((handle) => (
        <PreviewUnit key={handle.id} handle={handle} />
      ))}
    </div>
  )
}

function PreviewUnit({ handle }: { handle: ContentHandle }) {
  const worksheet = useContext(WorksheetCheck)
  switch (handle.type) {
    case "text":
      return <PreviewRichText handle={handle.field("content")} />
    case "single-choice":
    case "multiple-choice":
      return <ChoicePreview handle={handle} />
    case "text-input":
      return <TextInputPreview handle={handle} />
    case "fill-in-the-blank":
      return <FillInTheBlankPreview handle={handle} />
    case "drag-and-drop-blanks":
      return <DragAndDropBlanksPreview handle={handle} />
    case "image-drag-and-drop":
      return <ImageDragAndDropPreview handle={handle} />
    case "free-text":
      return <FreeTextPreview handle={handle} />
    case "worksheet":
      return (
        <WorksheetPreview handle={handle} renderChild={(child) => <PreviewUnit handle={child} />} />
      )
    case "interactive-video":
      if (worksheet)
        return (
          <WorksheetVideoPreview
            handle={handle}
            renderChild={(child) => <PreviewUnit handle={child} />}
          />
        )
      return (
        <InteractiveVideoPreview
          handle={handle}
          renderChild={(child) => <PreviewUnit handle={child} />}
        />
      )
  }
}
