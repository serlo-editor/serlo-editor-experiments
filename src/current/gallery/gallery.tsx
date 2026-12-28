import { Menu, RotateCcw, X } from "lucide-react"
import { Component, useRef, useState, type ReactNode } from "react"
import { modules } from "virtual:story-registry"

import styles from "./gallery.module.css"

type Story = { id: string; name: string; title: string; component: () => ReactNode }
type StoryFile = { path: string; name: string; single: boolean; stories: Story[] }

// Similar exercise types sit next to each other; unlisted stories follow alphabetically.
const storyOrder = [
  "RichTextBlock",
  "SingleChoice",
  "MultipleChoice",
  "TextInput",
  "FreeText",
  "FillInTheBlank",
  "DragAndDropBlanks",
  "ImageDragAndDrop",
  "InteractiveVideo",
  "Worksheet",
].map(displayName)

const storyFiles: StoryFile[] = modules.map(({ file, exports }) => {
  const path = file.replace(/\.stories\.tsx$/, "")
  const name =
    typeof exports.title === "string"
      ? exports.title
      : displayName(path.slice(path.lastIndexOf("/") + 1))
  const components = Object.entries(exports).filter(
    (entry): entry is [string, () => ReactNode] => typeof entry[1] === "function",
  )
  const single = components.length === 1
  const stories = components
    .map(([exportName, component]) => {
      const storyName = displayName(exportName)
      return {
        id: `${path}/${exportName}`,
        name: storyName,
        title: single ? name : `${name} / ${storyName}`,
        component,
      }
    })
    .sort((a, b) => a.id.localeCompare(b.id, "en"))
  return { path, name, single, stories }
})
storyFiles.sort((a, b) => orderOf(a) - orderOf(b))
const stories = storyFiles.flatMap((file) => file.stories)

function orderOf({ name }: StoryFile) {
  const index = storyOrder.indexOf(name)
  return index === -1 ? storyOrder.length : index
}

function displayName(identifier: string) {
  return identifier
    .replaceAll("-", " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
}

function Navigation({ files, active }: { files: StoryFile[]; active: string | undefined }) {
  return (
    <ul className={styles.navigationList}>
      {files.map((file) => (
        <li key={file.path}>
          <h2>
            <StoryLink
              story={file.stories[0]}
              current={file.single && file.stories[0]?.id === active}
            >
              {file.name}
            </StoryLink>
          </h2>
          {!file.single && (
            <ul className={styles.navigationList}>
              {file.stories.map((story) => (
                <li key={story.id}>
                  <StoryLink story={story} current={story.id === active}>
                    {story.name}
                  </StoryLink>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  )
}

function StoryLink({
  story,
  current,
  children,
}: {
  story: Story | undefined
  current: boolean
  children: ReactNode
}) {
  return (
    <a
      aria-current={current ? "page" : undefined}
      href={story && `?story=${encodeURIComponent(story.id)}`}
    >
      {children}
    </a>
  )
}

class StoryBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  override render() {
    if (this.state.error) {
      return (
        <div role="alert" className={styles.storyError}>
          <strong>Story could not render.</strong>
          <p>{this.state.error.message}</p>
        </div>
      )
    }
    return this.props.children
  }
}

export default function Gallery() {
  const selectedId = new URLSearchParams(window.location.search).get("story") ?? stories[0]?.id
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const menuButton = useRef<HTMLButtonElement>(null)
  const [search, setSearch] = useState("")
  const [reset, setReset] = useState(0)
  const selected = stories.find((story) => story.id === selectedId)
  const query = search.toLowerCase()
  const matches = storyFiles
    .map((file) => ({
      ...file,
      stories: file.stories.filter(
        (story) =>
          story.id.toLowerCase().includes(query) || story.title.toLowerCase().includes(query),
      ),
    }))
    .filter((file) => file.stories.length > 0)
  const content = selected ? (
    <StoryBoundary key={`${selected.id}:${reset}`}>
      <selected.component />
    </StoryBoundary>
  ) : (
    <p role="alert">{stories.length ? "Story not found." : "No stories found."}</p>
  )

  return (
    <div className={styles.gallery}>
      <header className={styles.header}>
        <h1>Serlo Editor</h1>
        <div className={styles.headerContent}>
          <div id="story-title-bar" className={styles.title}>
            <h2>
              <button
                type="button"
                ref={menuButton}
                className={styles.menuButton}
                title="Toggle sidebar"
                aria-expanded={sidebarOpen}
                onClick={() => setSidebarOpen((open) => !open)}
              >
                <Menu aria-hidden="true" size={16} strokeWidth={3} />
                {selected?.title ?? "Story not found"}
              </button>
            </h2>
          </div>
          {selected && (
            <button
              type="button"
              className={styles.resetButton}
              onClick={() => setReset((value) => value + 1)}
            >
              <RotateCcw aria-hidden="true" size={16} />
              Reset story
            </button>
          )}
        </div>
      </header>
      {sidebarOpen && (
        <aside className={styles.sidebar} aria-label="Stories">
          <button
            type="button"
            className={styles.closeButton}
            aria-label="Close sidebar"
            title="Close sidebar"
            onClick={() => {
              setSidebarOpen(false)
              menuButton.current?.focus()
            }}
          >
            <X aria-hidden="true" size={16} strokeWidth={3} />
          </button>
          <nav aria-label="Story navigation">
            {matches.length ? (
              <Navigation files={matches} active={selectedId} />
            ) : (
              <p>No matches.</p>
            )}
          </nav>
          <input
            type="search"
            aria-label="Filter stories"
            placeholder="Filter stories…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </aside>
      )}
      <main className={styles.canvas} data-story-content>
        {content}
      </main>
    </div>
  )
}
