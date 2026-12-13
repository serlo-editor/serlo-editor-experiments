# React component styles

Co-locate `Button.tsx` and `Button.module.css`. Import the CSS Module as `styles` and apply its scoped classes:

```tsx
import styles from "./Button.module.css"

export function Button() {
  return <button className={styles.button}>Click</button>
}
```

Avoid global selectors and CSS-in-JS. Keep theme defaults on the [editor root](../src/editor/SerloEditor.module.css), not the host page. Reuse tokens by purpose; define missing shared roles centrally. See [visual defaults](DESIGN.md#visual-defaults) for colors, typography and spacing.
