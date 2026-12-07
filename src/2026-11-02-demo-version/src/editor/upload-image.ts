/**
 * Uploads an image the author picked and resolves to the `src` the editor stores for it.
 *
 * shortcut: mock that inlines the file as a data URL into the document, replace with a real
 * upload that returns the hosted image URL.
 */
export function uploadImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.addEventListener("load", () => resolve(String(reader.result)))
    reader.addEventListener("error", () => reject(reader.error))
    reader.readAsDataURL(file)
  })
}

/** Lets the author pick an image file, then uploads it; resolves to null when cancelled. */
export function pickAndUploadImage(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "image/*"
    input.addEventListener("cancel", () => resolve(null))
    input.addEventListener("change", () => {
      const file = input.files?.[0]
      if (file) uploadImage(file).then(resolve, reject)
      else resolve(null)
    })
    input.click()
  })
}
