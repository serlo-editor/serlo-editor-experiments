import { Component, useState, type ReactNode } from "react"
import { modules } from "virtual:story-registry"

import styles from "./gallery.module.css"

type Story = { id: string; name: string; title: string; component: () => ReactNode }
type StoryFile = { path: string; name: string; single: boolean; stories: Story[] }

const storyFiles: StoryFile[] = modules.map(({ file, exports }) => {
  const path = file.replace(/\.stories\.tsx$/, "")
  const name = displayName(path.slice(path.lastIndexOf("/") + 1))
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
const stories = storyFiles.flatMap((file) => file.stories)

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
  const params = new URLSearchParams(window.location.search)
  const selectedId = params.get("story") ?? stories[0]?.id
  const preview = params.get("preview") === "true"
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

  if (preview) return <main className={styles.standalone}>{content}</main>

  return (
    <div className={styles.gallery}>
      <aside className={styles.sidebar} aria-label="Stories">
        <h1 className={styles.eyebrow}>Serlo Editor</h1>
        <input
          type="search"
          aria-label="Search stories"
          placeholder="Search stories…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <nav aria-label="Story navigation">
          {matches.length ? <Navigation files={matches} active={selectedId} /> : <p>No matches.</p>}
        </nav>
      </aside>
      <main className={styles.mainPane}>
        <header className={styles.mainHeader}>
          <div id="story-title-bar" className={styles.title}>
            <h2 className={styles.eyebrow}>{selected?.title ?? "Story not found"}</h2>
          </div>
          {selected && (
            <div className={styles.headerActions}>
              <button type="button" onClick={() => setReset((value) => value + 1)}>
                ↺ Reset story
              </button>
              <a href={`?story=${encodeURIComponent(selected.id)}&preview=true`}>Open preview ↗</a>
            </div>
          )}
        </header>
        <div className={styles.canvas} data-story-content>
          {content}
        </div>
      </main>
    </div>
  )
}
