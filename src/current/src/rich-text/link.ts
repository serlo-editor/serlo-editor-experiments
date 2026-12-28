/** The URL of what an author entered, "https://" is optional. Null when it is not a web or mail link. */
export function parseLink(text: string): string | null {
  const href = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`
  return isSafeLink(href) ? href : null
}

export function isSafeLink(href: string): boolean {
  return URL.canParse(href) && ["http:", "https:", "mailto:"].includes(new URL(href).protocol)
}
