import { Component, useState, type ReactNode } from "react"

import { storyModules } from "./stories.generated"

import "./app.css"

type Story = { id: string; name: string; component: () => ReactNode }
type Branch = { children: Map<string, Branch>; stories: Story[] }

const stories: Story[] = Object.entries(storyModules)
  .flatMap(([path, module]) =>
    Object.entries(module).flatMap(([name, component]) =>
      name !== "default" && isStory(component)
        ? [{ id: `${path.replace(/\.stories\.tsx$/, "")}/${name}`, name, component }]
        : [],
    ),
  )
  .sort((a, b) => a.id.localeCompare(b.id))

function isStory(value: unknown): value is () => ReactNode {
  return typeof value === "function"
}

export default function App() {
  const [reset, setReset] = useState(0)
  const [query, setQuery] = useState("")
  const params = new URLSearchParams(window.location.search)
  const requested = params.get("story")
  const selected = requested ? stories.find((story) => story.id === requested) : stories[0]
  const preview = params.get("preview") === "true"
  const matches = stories.filter((story) =>
    story.id.toLowerCase().includes(query.trim().toLowerCase()),
  )

  if (preview) {
    return (
      <main className="preview-only">
        {selected ? (
          <StoryBoundary key={`${selected.id}:${reset}`}>
            <selected.component />
          </StoryBoundary>
        ) : (
          <p>Story not found.</p>
        )}
      </main>
    )
  }

  return (
    <div className="playground">
      <aside className="sidebar">
        <header className="sidebar-header">
          <span className="eyebrow">Component playground</span>
          <h1>Gallery</h1>
          <p>Explore components in isolation.</p>
        </header>
        <label className="search-label" htmlFor="story-search">
          Search stories
        </label>
        <input
          id="story-search"
          type="search"
          placeholder="Find a story…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <nav aria-label="Stories">
          {matches.length ? (
            <StoryTree stories={matches} selected={selected?.id} />
          ) : (
            <p className="empty-search">No stories match your search.</p>
          )}
        </nav>
        <footer>{stories.length} stories</footer>
      </aside>
      <main className="workspace">
        <header className="workspace-header">
          <div>
            <span className="eyebrow">Preview</span>
            <h2>{selected?.name ?? "Story not found"}</h2>
            {selected && <p>{selected.id.replaceAll("/", " / ")}</p>}
          </div>
          {selected && (
            <div className="actions">
              <a href={`${storyUrl(selected.id)}&preview=true`} target="_blank" rel="noreferrer">
                Open preview ↗
              </a>
              <button type="button" onClick={() => setReset((value) => value + 1)}>
                Reset story
              </button>
            </div>
          )}
        </header>
        <div className="canvas">
          {selected ? (
            <div className="story-surface" key={`${selected.id}:${reset}`}>
              <StoryBoundary>
                <selected.component />
              </StoryBoundary>
            </div>
          ) : (
            <div className="story-surface">
              <p>That story does not exist. Choose one from the sidebar.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

function StoryTree({ stories, selected }: { stories: Story[]; selected?: string }) {
  const root: Branch = { children: new Map(), stories: [] }
  for (const story of stories) {
    const parts = story.id.split("/")
    let branch = root
    for (const part of parts.slice(0, -1)) {
      let child = branch.children.get(part)
      if (!child) {
        child = { children: new Map(), stories: [] }
        branch.children.set(part, child)
      }
      branch = child
    }
    branch.stories.push(story)
  }
  return <StoryBranch branch={root} selected={selected} />
}

function StoryBranch({ branch, selected }: { branch: Branch; selected?: string }) {
  return (
    <ul className="story-list">
      {[...branch.children].map(([label, child]) => (
        <li key={label}>
          <details open>
            <summary>{label.replaceAll("-", " ")}</summary>
            <StoryBranch branch={child} selected={selected} />
          </details>
        </li>
      ))}
      {branch.stories.map((story) => (
        <li key={story.id}>
          <a href={storyUrl(story.id)} aria-current={story.id === selected ? "page" : undefined}>
            {story.name}
          </a>
        </li>
      ))}
    </ul>
  )
}

function storyUrl(id: string) {
  return `?story=${id.split("/").map(encodeURIComponent).join("/")}`
}

class StoryBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override render() {
    return this.state.failed ? (
      <div role="alert" className="story-error">
        This story could not be rendered. Reset it or choose another story.
      </div>
    ) : (
      this.props.children
    )
  }
}
