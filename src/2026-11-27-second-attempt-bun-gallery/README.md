# Bun Gallery

A small React fixture explorer. No story registration or custom story API.

```bash
bun run playground          # development server with HMR at http://localhost:3000
bun run playground:build    # static site in dist/
```

Add `src/**/*.stories.tsx` files with named, zero-argument React function exports. Each export appears in the sidebar under its source directory and file name. The discovery script regenerates `src/stories.generated.ts` when story files are added or removed during development. Story code can import providers, storage, and application state without importing the playground.

A story's URL is `/?story=examples/choice/SingleChoice`. Add `&preview=true` for a chrome-free fixture suitable for embedding or automated browser tests. The normal view has a reset button that remounts the selected story. Browser tests belong in separate `*.e2e.test.ts` files and can navigate to these stable URLs with `Bun.WebView`; they are excluded from the ordinary `bun run test` script.

The HTML build emits relative asset paths so `dist/` can be hosted at the root or under a GitHub Pages subdirectory. Run `bun run fix` from this package after changes.
