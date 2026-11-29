# Editor framework design guide

This guide defines the default visual language and interaction principles of an independent educational editor framework originating from Serlo. It primarily instructs AI coding agents implementing or modifying UI. It is framework-independent and does not govern the surrounding host application.

## 1. Design intent

- **Content first.** Learning material is the main visual focus. Editing chrome, metadata and decoration remain subordinate.
- **Minimalistic and friendly.** Use clear typography, generous but purposeful whitespace, soft corners and restrained colors. Avoid visual clutter without hiding useful functionality.
- **Easy to discover and use.** Teachers with limited technical proficiency are the primary authoring audience. They should be able to find, understand and operate features without technical knowledge, instructions or experimentation with hidden controls.
- **Inclusive.** Learner-facing interfaces should work for children, teenagers and adults. Keep language, visuals and interaction patterns approachable without making the interface childish.
- **Consistent.** Similar actions and components should look and behave similarly across content types and modes.

When minimalism conflicts with discoverability, prioritize discoverability. When visual fidelity conflicts with accessibility, prioritize accessibility.

## 2. How to use this guide

- **MUST** denotes a requirement; **SHOULD** denotes a default that may be changed for a concrete design or usability reason; **MAY** denotes implementation discretion.
- Agents MUST consult the relevant new mockup when implementing a represented component. Follow its visual structure and interaction affordances closely; do not copy screenshot artifacts or assume unshown states are specified.
- Agents SHOULD derive missing designs from the closest existing component and the principles in this guide. Do not block routine implementation on unspecified visual details.
- Prefer existing semantic tokens, shared primitives and local conventions over introducing new variants. Introduce new tokens only when existing roles cannot express a recurring need.
- Do not redesign unrelated UI as part of a feature or bug fix. Document material new reusable patterns and intentional departures from this guide.

### Reference hierarchy

1. [New editor design mockups](https://github.com/serlo-editor/serlo-editor-experiments/tree/main/design): primary reference for component appearance, structure and interaction affordances.
2. [Existing Serlo editor](https://de.serlo.org/editor): secondary reference for established educational editing patterns where new mockups are silent.
3. [Original Serlo design guide](https://de.serlo.org/___design): nonbinding inspiration for brand heritage, typography and visual character.

Explicit requirements in this guide govern cross-cutting concerns such as palette, usability and accessibility. Do not reinstate legacy styling simply because it exists in the older editor. The framework is not required to reproduce Serlo's complete visual identity.

## 3. Color

Use one primary interactive accent, blue-violet, and one secondary identity color, Serlo Blue. Both authoring and learner interfaces share this palette. Neutral surfaces and typography dominate; saturated color communicates meaningful information or interaction.

### Default palette

| Semantic role               | Suggested CSS token      | Default   |
| --------------------------- | ------------------------ | --------- |
| Primary accent              | `--color-accent`         | `#4F5DBB` |
| Accent-tinted surface       | `--color-accent-subtle`  | `#F2F3FC` |
| Secondary / Serlo Blue      | `--color-secondary`      | `#007EC1` |
| Link text                   | `--color-link`           | `#0076B9` |
| Main text                   | `--color-text`           | `#171717` |
| Muted text                  | `--color-text-muted`     | `#666666` |
| Decorative border / divider | `--color-border`         | `#D4D4D4` |
| Functional control border   | `--color-border-strong`  | `#8A8A8A` |
| Secondary surface           | `--color-surface-subtle` | `#F8F8F8` |
| Main surface                | `--color-surface`        | `#FFFFFF` |
| Keyboard focus              | `--color-focus`          | `#4F5DBB` |

Use blue-violet for primary actions, selections and focus. Use Serlo Blue sparingly for secondary informational accents; use the darker link token for ordinary link text. Do not create two competing primary action styles. Use white for content and off-white for secondary workspace surfaces. Light violet is suitable for tinted headers and selected backgrounds.

The legacy sunflower, participation green, parrot green and berry are not core UI colors. They MAY appear in authored educational content or illustrations. Do not use a rainbow of colors to differentiate content types: use semantic icons and labels.

### Feedback colors

| Meaning             | Foreground | Subtle background |
| ------------------- | ---------- | ----------------- |
| Success / correct   | `#166534`  | `#DCFCE7`         |
| Error / incorrect   | `#B91C1C`  | `#FEE2E2`         |
| Warning / attention | `#92400E`  | `#FEF3C7`         |

Feedback colors MUST retain their semantic meaning. Do not use them as arbitrary decorative accents or as the sole indicator of status. Selection is not correctness; distinguish these states visually and semantically.

### Contrast and theming

The palette is a set of default design choices, not exact values extracted from mockups. Validate actual foreground/background pairs, including hover, focus and host overrides. Serlo Blue (`#007EC1`) has approximately 4.42:1 contrast on white; use the darker link token for normal text. Light borders are decorative and must not be the only visual boundary of a control that requires a higher-contrast indicator.

Use semantic tokens rather than raw hex values in components. Prepare tokens for a future dark theme, but dark-mode implementation is not required now.

## 4. Typography

- Default font: **Karla**, with a sans-serif fallback. Host applications MAY override it.
- Default interface text: **1rem (16px)**. Default learner content: **1.125rem (18px)**. Exercise prompts and answer content use the learning-content scale, not compact toolbar typography.
- Prefer regular (400), medium (500) and bold (700). Use weight and size to establish hierarchy; avoid excessive variations.
- Prefer left-aligned text, meaningful headings and readable line heights. Use typography rather than decorative heading separators.
- Handwritten Caveat, scribbles and playful illustrations are optional, not part of core UI.

Suggested starting scale (px equivalents assume a 16px root):

| Role                    | Size            | Weight  | Line height |
| ----------------------- | --------------- | ------- | ----------- |
| Secondary label / badge | 0.875rem (14px) | 400–500 | 1.4         |
| Interface text          | 1rem (16px)     | 400     | 1.4         |
| Learning body           | 1.125rem (18px) | 400     | 1.5         |
| Small heading           | 1.25rem (20px)  | 700     | 1.3         |
| Section heading         | 1.5rem (24px)   | 700     | 1.3         |
| Main heading            | 2rem (32px)     | 700     | 1.25        |

Treat this scale as a default, not a mandatory size for every embedding. Preserve semantic heading order, text zoom, wrapping and mathematical readability. Do not distort formulas, diagrams or mathematical notation to fit decorative containers.

## 5. Spacing, shape and elevation

- SHOULD use a 4px-based spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48px. Group related elements closely; use larger gaps between unrelated groups.
- SHOULD use 4px radii for compact elements, 8px for ordinary fields and buttons, and 12px for larger containers. Circular indicators remain appropriate for radio controls and round icon buttons.
- Prefer thin neutral borders and flat surfaces. Use whitespace first to establish separation; avoid a card around every paragraph or exercise.
- Use subtle shadows for answer options and interactive input surfaces where consistent with the mockups. Reserve stronger elevation for floating menus and dialogs. Avoid decorative gradients and heavy shadows.
- Do not force a global reading width. Allow host applications to constrain content width. Adapt components to their available container, not only the viewport.

## 6. Authoring and learner modes

Share design foundations across four contexts: authoring, read-only presentation, interactive learning and evaluation. Preview renders the appropriate learner context rather than inventing a separate visual language.

Authoring layouts MAY differ from learner layouts; strict WYSIWYG is not required. In particular, structured exercises may use labeled authoring forms and a separate interactive preview. Where possible, preserve the content's visual structure and avoid unnecessary duplication. Never expose correct answers or edit-only controls prematurely in learner mode.

### Authoring usability

- MUST make frequent actions visible and discoverable. Hover may enhance a control, never be its only access path.
- Use clear domain language (e.g. "Add answer", "Delete image"), not implementation terminology such as node, schema or plugin.
- Prefer labeled inline or persistent controls for common operations. Use contextual menus for less common actions and progressive disclosure for advanced settings.
- Prefer visible labels for fields and unfamiliar actions. Placeholders may provide examples or next steps, but do not replace labels. Tooltips supplement rather than replace essential visible information.
- Show selection with a clear accent outline or border; distinguish this from keyboard focus and correctness.
- Keep actions in predictable locations across components. Give immediate feedback and actionable error messages.
- Prefer undo or another recovery path for destructive changes when feasible; confirm irreversible actions where appropriate. Teachers should be able to experiment without fear of losing content.
- Keyboard shortcuts are optional accelerators, not prerequisites for ordinary use.

### Preview

Preview SHOULD use the same learner components and styling as actual learner rendering, with isolated interaction state. The split-view mockup is a reference for separating labeled authoring fields from the preview area. A device-shaped frame is optional; preview must remain usable in narrow and wide containers without it.

## 7. Educational component patterns

These are defaults derived from new mockups. Consult the corresponding PNG in the [design directory](https://github.com/serlo-editor/serlo-editor-experiments/tree/main/design) before implementing a component.

| Component           | Visual and interaction pattern                                                                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Exercise type badge | Compact, outlined label; contextual help when useful. Visible by default, configurable. Subordinate to prompt.                                                 |
| Exercise prompt     | Readable learning text above interaction; no mandatory outer card.                                                                                             |
| Single choice       | Stacked, rounded answer rows with a radio indicator; whole row selectable.                                                                                     |
| Multiple choice     | Same visual family as single choice, with checkbox indicators.                                                                                                 |
| Text input          | Rounded single-line field, clear boundary, subtle shadow.                                                                                                      |
| Free text           | Multiline variant of text input.                                                                                                                               |
| Fill in the gaps    | Compact inline inputs that work in text and table cells.                                                                                                       |
| Drag and drop       | Lightweight answer chips, clear drop targets, accessible non-drag alternative.                                                                                 |
| Content box         | Neutral rounded border, lightly tinted header, optional semantic icon and label, white body. Use the same color family for definitions, examples and theorems. |
| Spoiler             | Content-box family with clear disclosure indicator and meaningful title; reuse this visual pattern for hints and solutions where appropriate.                  |
| Table               | Rounded outer outline, thin internal grid, tinted header with bold text. Keep table semantics.                                                                 |
| Image gallery       | Tinted container and rounded image tiles where appropriate; discoverable navigation and overflow controls.                                                     |
| Interactive embed   | Compact type badge where useful; separately bordered embed region, responsive to available width.                                                              |

Exercises should not decide presentation policy for an entire worksheet. Feedback timing, hint availability, submission, retry and solution visibility SHOULD follow the surrounding learning context. Do not infer correctness styling before the relevant evaluation state.

Preserve meaningful educational images and diagrams without clipping or obligatory rounded corners. Nested components should respect parent layout and spacing rather than duplicating padding or borders.

## 8. Icons and motion

- Default icon family: Lucide, using consistent outline weight and size. Equivalent implementations MAY be used when required by the framework or host; avoid mixing visual icon styles unnecessarily.
- Label unfamiliar or important actions. Icon-only controls must have accessible names and sufficiently large interaction targets.
- Use short, functional transitions to communicate state changes. Avoid purely ornamental motion or unnecessary layout animation. Respect reduced-motion preferences.

## 9. Accessibility and responsiveness

Target [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/). Agents MUST account for accessibility when implementing new UI; visual similarity alone is not sufficient.

- Ensure appropriate contrast (normally 4.5:1 for ordinary text, 3:1 for large text and relevant non-text controls, subject to WCAG exceptions).
- Provide clear keyboard focus, logical focus order and keyboard operation. Do not remove focus indicators without a visible replacement.
- Use semantic buttons, links, input controls, headings, tables and disclosure states. Label controls programmatically and visibly where appropriate.
- Provide default, hover, focus-visible, active, selected, disabled, correct and incorrect states where applicable. Do not communicate information through color alone.
- Prefer 44px touch targets for common controls; satisfy applicable WCAG AA minimum target-size requirements.
- Provide accessible alternatives to drag-only interactions. Avoid hover-only functionality.
- Support text zoom, narrow containers, touch and keyboard use. Let ordinary text reflow; allow meaningful local scrolling where content such as a wide table requires it.

## 10. Implementation and embedding

This guide specifies visual outcomes and interaction requirements, not a component architecture, CSS framework or rendering technology.

- Use CSS custom properties as the default public theming mechanism for colors, typography, spacing and shape. Keep defaults centralized and scope styles and tokens to the editor so they do not leak into host applications.
- Prefer semantic tokens over primitive values in component styles; introduce component-specific tokens only when needed. For example, an answer selection border can reference `--color-accent` rather than a hard-coded hex value.
- Allow deliberate host customization while retaining a coherent default appearance. Host themes must also meet accessibility requirements.
- Prefer container-based responsive behavior. Do not assume the framework is rendered full-screen or inside a particular application shell.
- Reuse shared primitives and interaction states. Keep framework or application-specific requirements outside this document.

## 11. Agent review checklist

Before completing a UI change, check:

- [ ] Relevant new mockup consulted, if one exists; intentional deviations explained.
- [ ] Learning content remains the primary visual focus.
- [ ] A nontechnical teacher can find and understand common authoring actions.
- [ ] Existing visual tokens, component patterns and interaction states reused.
- [ ] Authoring, preview and learner-specific information remains appropriately separated.
- [ ] Keyboard, touch, focus, contrast and narrow-container behavior checked.
- [ ] No unrelated redesign or unnecessary new styling dependency introduced.
- [ ] New reusable design conventions documented where appropriate.

## Reference notes

The new mockups are the primary visual reference; exact screenshot font, pixel-scale measurements and unshown states are not verified. The palette, spacing and typography defaults above are adopted design conventions, not claims about exact screenshot measurements. The older editor and original Serlo guide are secondary inspiration only. Legacy implementation references, if needed: [shared Tailwind tokens](https://github.com/serlo/frontend/blob/staging/packages/editor/src/assets/tailwind/tailwind-base.js), [component styles](https://github.com/serlo/frontend/blob/staging/packages/editor/src/assets/tailwind/components.css), [font definitions](https://github.com/serlo/frontend/blob/staging/apps/web/src/assets-webkit/fonts/default.css).
