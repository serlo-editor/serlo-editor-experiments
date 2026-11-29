import { Component, useState, type ReactNode } from "react"

import { modules } from "./story-registry.generated"

import styles from "./gallery.module.css"

type Story = { id: string; name: string; component: () => ReactNode }
type Group = { children: Map<string, Group>; stories: Story[] }

const stories: Story[] = modules
  .flatMap(({ file, exports }) =>
    Object.entries(exports)
      .filter((entry): entry is [string, () => ReactNode] => typeof entry[1] === "function")
      .map(([name, component]) => ({
        id: `${file.replace(/\.stories\.tsx$/, "")}/${name}`,
        name,
        component,
      })),
  )
  .sort((a, b) => a.id.localeCompare(b.id, "en"))

function groupStories(items: Story[]): Group {
  const root: Group = { children: new Map(), stories: [] }
  for (const story of items) {
    const segments = story.id.split("/")
    segments.pop()
    let group = root
    for (const segment of segments) {
      let child = group.children.get(segment)
      if (!child) {
        child = { children: new Map(), stories: [] }
        group.children.set(segment, child)
      }
      group = child
    }
    group.stories.push(story)
  }
  return root
}

function Navigation({ group, active }: { group: Group; active: string | undefined }) {
  return (
    <ul className={styles.navigationList}>
      {Array.from(group.children, ([name, child]) => (
        <li key={name}>
          <details open>
            <summary>{name.replaceAll("-", " ")}</summary>
            <Navigation group={child} active={active} />
          </details>
        </li>
      ))}
      {group.stories.map((story) => (
        <li key={story.id}>
          <a
            aria-current={story.id === active ? "page" : undefined}
            href={`?story=${encodeURIComponent(story.id)}`}
          >
            {story.name}
          </a>
        </li>
      ))}
    </ul>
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
  const matches = stories.filter((story) => story.id.toLowerCase().includes(query))
  const content = selected ? (
    <StoryBoundary key={`${selected.id}:${reset}`}>
      <selected.component />
    </StoryBoundary>
  ) : (
    <p role="alert">{stories.length ? "Story not found." : "No stories found."}</p>
  )

  if (preview) return <main className={styles.standalone}>{content}</main>

  return (
    <div className={styles.playground}>
      <aside className={styles.sidebar} aria-label="Stories">
        <header className={styles.sidebarHeader}>
          <span className={styles.eyebrow}>Component playground</span>
          <h1>Gallery</h1>
          <p>Explore editor building blocks in isolation.</p>
        </header>
        <label className={styles.searchLabel} htmlFor="story-search">
          Search stories
        </label>
        <input
          id="story-search"
          type="search"
          placeholder="Search stories…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <nav aria-label="Story navigation">
          {matches.length ? (
            <Navigation group={groupStories(matches)} active={selectedId} />
          ) : (
            <p>No matches.</p>
          )}
        </nav>
        <footer>{stories.length} stories · Bun + React</footer>
      </aside>
      <main className={styles.mainPane}>
        <header className={styles.mainHeader}>
          <div>
            <span className={styles.eyebrow}>Selected story</span>
            <h2>{selected?.name ?? "Story not found"}</h2>
            <span className={styles.storyPath}>{selected?.id}</span>
          </div>
          {selected && (
            <div className={styles.headerActions}>
              <a href={`?story=${encodeURIComponent(selected.id)}&preview=true`}>Open preview ↗</a>
              <button type="button" onClick={() => setReset((value) => value + 1)}>
                ↺ Reset story
              </button>
            </div>
          )}
        </header>
        <div className={styles.canvas}>{content}</div>
      </main>
    </div>
  )
}
