import { renderCodeBlock } from "./code-block.ts"
import { renderEquationChain } from "./equation-chain.ts"
import { externalLinkAttributes, parseLink } from "./link.ts"
import { renderMath } from "./math.ts"
import { boxTypeLabel, createBoxIcon } from "./titled-block.ts"

/**
 * Finishes serialized rich text for learners: the document keeps formulas as TeX, spoilers
 * as plain blocks and box types as attributes, while node views render them in the editor.
 */
export function renderStaticRichText(root: ParentNode) {
  // stored or pasted documents can contain any URL, including `javascript:` ones
  root.querySelectorAll("a").forEach((link) => {
    // links recognized while typing are stored as typed, e.g. without "https://"
    const href = parseLink(link.getAttribute("href") ?? "")
    if (!href) {
      link.removeAttribute("href")
      return
    }
    link.setAttribute("href", href)
    link.target = externalLinkAttributes.target
    link.rel = externalLinkAttributes.rel
  })

  root.querySelectorAll<HTMLElement>("span.math").forEach((element) => {
    renderMath(element.dataset.latex ?? "", element, element.dataset.display === "true")
  })

  root.querySelectorAll("pre").forEach(renderCodeBlock)

  root.querySelectorAll<HTMLElement>("div.equation-chain").forEach(renderEquationChain)

  root.querySelectorAll<HTMLElement>("div.spoiler").forEach((spoiler) => {
    const details = document.createElement("details")
    details.className = "spoiler"
    const summary = document.createElement("summary")
    summary.className = "spoiler__title"
    const title = spoiler.querySelector(":scope > .spoiler__title")
    summary.append(...(title?.childNodes ?? []))
    if (!summary.textContent?.trim()) summary.textContent = "Spoiler"
    const content = spoiler.querySelector(":scope > .spoiler__content")
    details.append(summary, ...(content ? [content] : []))
    spoiler.replaceWith(details)
  })

  root.querySelectorAll<HTMLElement>("div.box").forEach((box) => {
    const title = box.querySelector(":scope > .box__title")
    if (!title) return
    const label = box.dataset.box === "blank" ? "" : boxTypeLabel(box.dataset.box ?? "")
    if (label) {
      const badge = document.createElement("span")
      badge.className = "box__badge"
      const icon = createBoxIcon(box.dataset.box ?? "")
      badge.append(...(icon ? [icon] : []), label)
      title.prepend(badge)
    } else if (!title.textContent?.trim()) {
      title.remove()
    }
  })

  // media still waiting for a link has nothing to show
  root
    .querySelectorAll("img:not([src]), img[src=''], .embed:not(:has(iframe))")
    .forEach((media) => media.remove())

  // images following each other become one gallery learners scroll through
  root.querySelectorAll("img").forEach((image) => {
    if (image.previousElementSibling?.tagName === "IMG") return
    const images: Element[] = [image]
    let next = image.nextElementSibling
    while (next?.tagName === "IMG") {
      images.push(next)
      next = next.nextElementSibling
    }
    if (images.length < 2) return
    const gallery = image.ownerDocument.createElement("div")
    gallery.className = "image-gallery"
    image.before(gallery)
    for (const item of images) item.setAttribute("draggable", "false")
    gallery.append(...images)
    enableDragScroll(gallery)
  })
}

/** Mouse users drag the gallery sideways and throw it, as touch users swipe it. */
function enableDragScroll(gallery: HTMLElement) {
  let glide = 0
  const stopGlide = () => cancelAnimationFrame(glide)
  gallery.addEventListener("wheel", stopGlide, { passive: true })
  gallery.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return
    stopGlide()
    const startX = event.clientX
    const startScroll = gallery.scrollLeft
    // in pixels per millisecond, smoothed so one jittery sample does not decide the throw
    let velocity = 0
    let last = { x: event.clientX, time: event.timeStamp }
    const drag = new AbortController()
    gallery.setPointerCapture(event.pointerId)
    gallery.classList.add("image-gallery--dragging")
    gallery.addEventListener(
      "pointermove",
      (move) => {
        const elapsed = move.timeStamp - last.time
        if (elapsed > 0) velocity = 0.8 * ((last.x - move.clientX) / elapsed) + 0.2 * velocity
        last = { x: move.clientX, time: move.timeStamp }
        gallery.scrollLeft = startScroll - (move.clientX - startX)
      },
      { signal: drag.signal },
    )
    const end = (up: PointerEvent) => {
      drag.abort()
      gallery.classList.remove("image-gallery--dragging")
      // holding still before letting go means no throw
      if (up.type === "pointerup" && up.timeStamp - last.time < 100) glideFrom(velocity)
    }
    gallery.addEventListener("pointerup", end, { signal: drag.signal })
    gallery.addEventListener("pointercancel", end, { signal: drag.signal })
  })

  function glideFrom(initialVelocity: number) {
    let velocity = initialVelocity
    let position = gallery.scrollLeft
    let previous = performance.now()
    const step = (now: number) => {
      const elapsed = now - previous
      previous = now
      const max = gallery.scrollWidth - gallery.clientWidth
      position = Math.min(max, Math.max(0, position + velocity * elapsed))
      gallery.scrollLeft = position
      velocity *= 0.995 ** elapsed
      if (Math.abs(velocity) > 0.02 && position > 0 && position < max) {
        glide = requestAnimationFrame(step)
      }
    }
    glide = requestAnimationFrame(step)
  }
}
