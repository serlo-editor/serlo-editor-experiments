import { Component, useState, type ReactNode } from "react"
import { modules } from "virtual:story-registry"

import styles from "./gallery.module.css"

type Story = { id: string; groups: string[]; name: string; component: () => ReactNode }
type Group = { children: Map<string, Group>; stories: Story[] }

const stories: Story[] = modules
  .flatMap(({ file, exports }) => {
    const path = file.replace(/\.stories\.tsx$/, "")
    const groups = path
      .split("/")
      .map(displayName)
      .filter((group, index, names) => group !== names[index - 1])
    return Object.entries(exports)
      .filter((entry): entry is [string, () => ReactNode] => typeof entry[1] === "function")
      .map(([name, component]) => ({
        id: `${path}/${name}`,
        groups,
        name: displayName(name),
        component,
      }))
  })
  .sort((a, b) => a.id.localeCompare(b.id, "en"))

function displayName(identifier: string) {
  return identifier
    .replaceAll("-", " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
}

function groupStories(items: Story[]): Group {
  const root: Group = { children: new Map(), stories: [] }
  for (const story of items) {
    let group = root
    for (const segment of story.groups) {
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
            <summary>{name}</summary>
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
  const matches = stories.filter(
    (story) =>
      story.id.toLowerCase().includes(query) ||
      [...story.groups, story.name].join(" / ").toLowerCase().includes(query),
  )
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
      </aside>
      <main className={styles.mainPane}>
        <header className={styles.mainHeader}>
          <h2 className={styles.eyebrow}>
            {selected
              ? [...selected.groups, selected.name].slice(-2).join(" / ")
              : "Story not found"}
          </h2>
          {selected && (
            <div className={styles.headerActions}>
              <a href={`?story=${encodeURIComponent(selected.id)}&preview=true`}>Open preview ↗</a>
              <button type="button" onClick={() => setReset((value) => value + 1)}>
                ↺ Reset story
              </button>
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
