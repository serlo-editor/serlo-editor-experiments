import { Component, useState, type ReactNode } from "react"
import { createRoot } from "react-dom/client"

import { stories, type Story } from "./stories"

import "./styles.css"

function storyHref(id: string, preview = false) {
  const params = new URLSearchParams({ story: id })
  if (preview) params.set("preview", "true")
  return `?${params}`
}

type Group = { name: string; groups: Map<string, Group>; stories: Story[] }

function StoryNavigation({ items, selectedId }: { items: Story[]; selectedId?: string }) {
  const root: Group = { name: "", groups: new Map(), stories: [] }
  for (const story of items) {
    let group = root
    let previousPart = ""
    for (const part of story.group.split("/")) {
      if (part === previousPart) continue
      previousPart = part
      let child = group.groups.get(part)
      if (!child) {
        child = { name: part, groups: new Map(), stories: [] }
        group.groups.set(part, child)
      }
      group = child
    }
    group.stories.push(story)
  }
  return <nav aria-label="Stories">{renderGroup(root, selectedId)}</nav>
}

function renderGroup(group: Group, selectedId?: string): ReactNode {
  return (
    <ul>
      {[...group.groups.values()].map((child) => (
        <li key={child.name}>
          <details open>
            <summary>{child.name}</summary>
            {renderGroup(child, selectedId)}
          </details>
        </li>
      ))}
      {group.stories.map((story) => (
        <li key={story.id}>
          <a href={storyHref(story.id)} aria-current={story.id === selectedId ? "page" : undefined}>
            {story.name}
          </a>
        </li>
      ))}
    </ul>
  )
}

class StoryErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  override render() {
    if (this.state.error) return <p role="alert">Story failed: {this.state.error.message}</p>
    return this.props.children
  }
}

function App() {
  const params = new URLSearchParams(location.search)
  const id = params.get("story")
  const preview = params.get("preview") === "true"
  const [search, setSearch] = useState("")
  const [revision, setRevision] = useState(0)
  const selected = id === null ? stories[0] : stories.find((story) => story.id === id)
  const filtered = stories.filter((story) => story.id.toLowerCase().includes(search.toLowerCase()))

  const content = selected ? (
    <StoryErrorBoundary key={`${selected.id}:${revision}`}>
      <selected.Component />
    </StoryErrorBoundary>
  ) : (
    <p role="alert">{id === null ? "No stories found" : `Unknown story: ${id}`}</p>
  )

  if (preview) return <div className="preview">{content}</div>

  return (
    <div className="playground">
      <h1 className="sr-only">Editor Playground</h1>
      <main className="playground-main">
        <header className="playground-toolbar">
          <details className="playground-navigation">
            <summary>
              ☰ <span>Stories</span>
            </summary>
            <div className="playground-navigation-panel">
              <input
                type="search"
                placeholder="Search stories..."
                aria-label="Search stories"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <StoryNavigation key={search} items={filtered} selectedId={selected?.id} />
            </div>
          </details>
          {selected && (
            <>
              <h2>
                {selected.group.split("/").at(-1)} / {selected.name}
              </h2>
              <div className="playground-actions">
                <button onClick={() => setRevision((value) => value + 1)}>Reset</button>
                <a href={storyHref(selected.id, true)}>Standalone preview ↗</a>
              </div>
            </>
          )}
        </header>
        <div className="playground-canvas">{content}</div>
      </main>
    </div>
  )
}

createRoot(document.getElementById("root")!).render(<App />)
