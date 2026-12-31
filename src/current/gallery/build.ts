import { buildGallery } from "./build-gallery"

if (!(await buildGallery({ minify: true }))) process.exitCode = 1
