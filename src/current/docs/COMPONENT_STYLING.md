### Component Styling

- Use CSS Modules (`*.module.css`) for React component styles.
- Co-locate CSS files with their corresponding components.
- Import styles as `import styles from "./Button.module.css"`.
- Reference scoped classes via `className={styles.button}`.
- Avoid global CSS selectors and CSS-in-JS.

```tsx
import styles from "./Button.module.css";

export function Button() {
  return <button className={styles.button}>Click</button>;
}
```
