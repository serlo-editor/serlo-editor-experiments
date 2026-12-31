import { createIcon } from "./icons.ts"
import { uploadImage } from "./upload-image.ts"

// key of an unpaid Pixabay account, public in the legacy editor too, so no secret
const PIXABAY_API_KEY = "44761287-06b5809c17d0a9132219f5173"

const SUGGESTED_SEARCHES = [
  "Mathematik",
  "Natur",
  "Pflanzen",
  "Abenteuer",
  "Teamwork",
  "Reise",
  "Sport",
  "Chemie",
  "Labor",
  "Technologie",
  "Menschen",
  "Pyramide",
  "Zylinder",
  "Kunst",
  "Musik",
  "Schule",
]

interface PixabayImage {
  id: number
  webformatURL: string
  largeImageURL: string
  tags: string
}

/**
 * Opens a popup to search free images on Pixabay. The picked image is uploaded like one from
 * the author's computer, since Pixabay does not allow linking its images permanently.
 * Resolves to the image's `src`, or null when the popup is closed without picking one.
 * It opens inside `container` to inherit the editor theme.
 */
export function searchAndUploadPixabayImage(container: HTMLElement): Promise<string | null> {
  return new Promise((resolve) => {
    let picked: string | null = null
    let latestSearch = 0
    let debounce: ReturnType<typeof setTimeout> | undefined

    const dialog = create("dialog", "pixabay")
    const close = create("button", "pixabay__close")
    close.type = "button"
    close.setAttribute("aria-label", "Schließen")
    close.append(createIcon("close"))
    const header = create("div", "pixabay__header")
    header.append(create("h2", "pixabay__title", "Frei lizenzierte Bilder"), close)
    const input = create("input", "pixabay__input")
    input.type = "search"
    input.placeholder = "Suche"
    input.setAttribute("aria-label", "Bilder suchen")
    const suggestions = create("div", "pixabay__suggestions")
    suggestions.append(
      ...SUGGESTED_SEARCHES.map((query) => {
        const button = create("button", "pixabay__suggestion", query)
        button.type = "button"
        button.addEventListener("click", () => {
          input.value = query
          void search(query)
        })
        return button
      }),
    )
    const status = create("p", "pixabay__status")
    status.hidden = true
    const results = create("div", "pixabay__results")
    const body = create("div", "pixabay__body")
    body.append(input, suggestions, status, results)
    const footer = create(
      "p",
      "pixabay__footer",
      "Die Bilder werden von der freien Bilder-Datenbank von Pixabay zur Verfügung gestellt",
    )
    dialog.append(header, body, footer)

    const showStatus = (text: string | null) => {
      status.textContent = text ?? ""
      status.hidden = !text
    }

    async function search(query: string) {
      clearTimeout(debounce)
      if (!query.trim()) return
      const searchId = ++latestSearch
      showStatus("Suche nach Bildern …")
      try {
        const images = await fetchPixabayImages(query.trim())
        if (searchId !== latestSearch) return
        suggestions.hidden = images.length > 0
        showStatus(images.length > 0 ? null : "Keine Bilder gefunden")
        results.replaceChildren(...images.map(createResult))
      } catch {
        if (searchId === latestSearch) showStatus("Die Suche ist fehlgeschlagen")
      }
    }

    function createResult(image: PixabayImage) {
      const button = create("button", "pixabay__result")
      button.type = "button"
      const preview = create("img")
      preview.src = image.webformatURL.replace("_640", "_340")
      preview.alt = image.tags
      preview.loading = "lazy"
      button.append(preview)
      button.addEventListener("click", async () => {
        latestSearch++
        showStatus("Bild wird heruntergeladen …")
        results.inert = true
        try {
          picked = await uploadPixabayImage(image)
          dialog.close()
        } catch {
          showStatus("Das Bild konnte nicht geladen werden")
        } finally {
          results.inert = false
        }
      })
      return button
    }

    // like the legacy editor: search while typing from four characters, or on Enter
    input.addEventListener("input", () => {
      clearTimeout(debounce)
      // an emptied field (e.g. by its clear button) starts over with the suggestions
      if (!input.value.trim()) {
        latestSearch++
        results.replaceChildren()
        suggestions.hidden = false
        showStatus(null)
        return
      }
      if (input.value.trim().length > 3) debounce = setTimeout(() => search(input.value), 300)
    })
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return
      event.preventDefault()
      void search(input.value)
    })
    close.addEventListener("click", () => dialog.close())
    // a click on the dialog itself, not its content, is one on the backdrop
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close()
    })
    dialog.addEventListener("close", () => {
      clearTimeout(debounce)
      dialog.remove()
      resolve(picked)
    })

    container.append(dialog)
    dialog.showModal()
  })
}

async function fetchPixabayImages(query: string): Promise<PixabayImage[]> {
  const params = new URLSearchParams({
    key: PIXABAY_API_KEY,
    q: query,
    image_type: "photo",
    lang: "de",
    safesearch: "true",
  })
  const response = await fetch(`https://pixabay.com/api/?${params}`)
  if (!response.ok) throw new Error(`Pixabay answered ${response.status}`)
  const data: { hits?: PixabayImage[] } = await response.json()
  return data.hits ?? []
}

async function uploadPixabayImage(image: PixabayImage): Promise<string> {
  const response = await fetch(image.largeImageURL)
  if (!response.ok) throw new Error(`Pixabay answered ${response.status}`)
  const blob = await response.blob()
  const name = image.largeImageURL.split("/").pop() || `pixabay-${image.id}.jpg`
  return uploadImage(new File([blob], name, { type: blob.type }))
}

function create<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[Tag] {
  const created = document.createElement(tag)
  if (className) created.className = className
  if (text) created.textContent = text
  return created
}
