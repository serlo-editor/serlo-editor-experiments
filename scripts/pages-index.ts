export function renderPagesIndex({
  title,
  navigation,
  links,
  fontPath = "./",
}: {
  title: string
  navigation: readonly (readonly [href: string, label: string])[]
  links: string
  fontPath?: string
}) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(title === "Experiments" ? "Serlo Editor experiments" : title)}</title>
    <style>
      @font-face {
        font-family: "Inclusive Sans";
        src: url("${fontPath}inclusive-sans-latin-400-normal.woff2") format("woff2");
        font-display: swap;
      }
      @font-face {
        font-family: "Inclusive Sans";
        src: url("${fontPath}inclusive-sans-latin-700-normal.woff2") format("woff2");
        font-weight: 700;
        font-display: swap;
      }

      :root {
        --color-accent: #5364c8;
        --color-lavender: #f4f4ff;
        --gutter: clamp(1rem, 4vw, 4rem);
        font: 1rem/1.4 "Inclusive Sans", sans-serif;
        color: #202020;
        background: #faf8f7;
      }
      body { margin: 0; }
      a {
        display: flex;
        align-items: center;
        text-decoration: none;
        transition: background-color 150ms, border-color 150ms;
      }
      a:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 3px; }
      header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 1rem var(--gutter);
        background: white;
        border-bottom: 1px solid black;
        font-size: 1.1rem;
      }
      nav { display: flex; flex-wrap: wrap; gap: 0.5rem; }
      header a {
        gap: 0.5rem;
        padding: 0.5rem 1.25rem;
        border-radius: 999px;
        background: #4c60ba;
        color: white;
        font-size: 1rem;
        font-weight: 700;
      }
      header a:hover { background: #3e4f9e; }

      main { max-width: 48rem; margin: auto; padding: clamp(2rem, 4vw, 4rem) var(--gutter); }
      h1 { margin: 0 0 1.5rem; font-size: 1.5rem; }
      ul { display: grid; gap: 0.75rem; margin: 0; padding: 0; list-style: none; }
      li a {
        gap: 1rem;
        padding: 1rem 1.25rem;
        border: 1px solid #e5e5e5;
        border-radius: 0.75rem;
        background: white;
        box-shadow: 0 2px 4px rgb(0 0 0 / 10%);
        color: inherit;
        font-size: 1.125rem;
        overflow-wrap: anywhere;
      }
      li a:hover, li a:focus-visible { background: var(--color-lavender); border-color: var(--color-accent); }
      li a::after {
        content: "";
        flex: none;
        width: 0.45rem;
        height: 0.45rem;
        margin-left: auto;
        border: solid var(--color-accent);
        border-width: 2px 2px 0 0;
        transform: rotate(45deg);
      }
      .experiment-name::first-letter { text-transform: uppercase; }
      time {
        flex: 0 0 5.5rem;
        color: #4c60ba;
        font-size: 0.875rem;
      }
      @media (max-width: 36rem) {
        header a { padding-inline: 1rem; font-size: 0.875rem; }
        li a { display: grid; grid-template-columns: 1fr auto; gap: 0.25rem 1rem; }
        li a::after { grid-area: 1 / 2 / span 2; }
      }
    </style>
  </head>
  <body>
    <header>
      <strong>Serlo Editor</strong>
      <nav>
${navigation.map(([href, label]) => `        <a href="${escapeHtml(href)}">${escapeHtml(label)} <span aria-hidden="true">→</span></a>`).join("\n")}
      </nav>
    </header>
    <main>
      <h1>${escapeHtml(title)}</h1>
${links ? `      <ul>\n${links}\n      </ul>` : "      <p>No sites to show.</p>"}
    </main>
  </body>
</html>
`
}

export function getPagesBasePath() {
  const configuredBasePath = process.env.PAGES_BASE_PATH
  if (configuredBasePath) return `/${configuredBasePath.replace(/^\/+|\/+$/g, "")}/`

  const repositoryName = process.env.GITHUB_REPOSITORY?.split("/")[1]
  return repositoryName ? `/${repositoryName}/` : "/"
}

export function previewPath(name: string) {
  if (/^[a-z0-9][a-z0-9-]{0,254}$/.test(name)) return `previews/${name}/`
  // A separate namespace keeps encoding reversible. Chunk long refs into safe
  // path components; a trailing ~ marks a component that isn't a branch root.
  const encoded = Buffer.from(name).toString("base64url")
  const parts = encoded.match(/.{1,200}/g) ?? []
  return `previews/${parts.map((part, i) => `~${part}${i < parts.length - 1 ? "~" : ""}`).join("/")}/`
}

export function escapeHtml(value: string) {
  const entities: Record<string, string> = {
    '"': "&quot;",
    "&": "&amp;",
    "'": "&#39;",
    "<": "&lt;",
    ">": "&gt;",
  }
  return value.replace(/[&<>"']/g, (character) => entities[character] ?? character)
}
