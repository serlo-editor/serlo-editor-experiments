# Editor design guide

This guide covers the editor, learning content and feedback, not the host application. Teachers build exercises in labeled forms. Learners interact directly with the material. Keep the content recognizable across views without making the views identical.

## Choosing a reference

When references conflict, use this order:

1. Explicit requirements of the current task.
2. Accessibility and interaction requirements in this guide.
3. Intentional design decisions here, including departures from the demo.
4. Approved [shared components](../src/blocks/shared-components/) and their gallery stories.
5. The [November demo](#november-demo-index) for details not covered locally.
6. The closest related pattern and [visual defaults](#visual-defaults) for new UI.

Preserve established details even if a reference omits them. A white learner surface fits **inside** the preview phone frame; neither requirement overrides the other.

Don’t assume differences in current code are intentional. If a material conflict remains, ask before replacing an established design. Explain material departures and leave unrelated UI alone.

### Before changing UI

- Identify who can change what. Check both author and learner views, including focus, selection, submission, feedback and reset where applicable.
- Find the closest local component, its `*.stories.tsx` and styles. Compare layout, markup and behavior. Use the rendered reference when available; otherwise inspect the source. If no approved local pattern exists, consult the [demo index](#november-demo-index) subject to its access rule.
- Reuse local components. Share repeated patterns and add stories for meaningfully different states. Once approved, use those stories instead of returning to the demo.
- Reproduce the demo’s experience, not its architecture, state management or global CSS. Follow [component styling conventions](COMPONENT_STYLING.md). Adapt to container width, not viewport width. Accessibility takes precedence over visual fidelity.

## Authoring

**Standalone text** starts with an accessibly named rich-text field. No exercise badge, type heading or help button by default. Learners see only formatted content.

**Exercises** start with an unboxed accent type label (0.85rem, medium) and contextual help available without hover. Follow with labeled sections such as **Aufgabenstellung** and **Antworten**. Explain unfamiliar rules directly under the label. Use familiar terms in the interface language, not schema or plugin names. Placeholders and tooltips never replace labels.

### Rich-text fields

- Put the toolbar above the text inside one rounded field. Show it on focus anywhere within the field, including its controls. Reserve its space when hidden so focus moves neither the text nor the next field.
- Start with a 42px minimum toolbar height and 12px vertical, 16px horizontal content padding. Reserve another toolbar height below the text to balance the empty field. Allow tool groups to wrap.
- Separate formatting, headings, lists, structured blocks and inserts with thin dividers. Use transparent buttons with 6px padding, light neutral hover and accent-on-lavender pressed states. Name every icon button accessibly. Omit unsupported actions; disable temporarily unavailable ones.
- Preserve text selection when applying commands. In tables, offer a menu to insert or delete rows and columns or delete the table. For gap text, end the toolbar with a labeled **Lücke** toggle. Single-line answers need no full toolbar.
- Keep collaborators’ named carets near their text and distinct from local focus, selection and feedback.

### Repeated answers

Stack flat, single-line fields. Put a named trash button beside each field, after its trailing edge, and a visible plus-and-text action below the list, e.g. **Neue Antwort hinzufügen**.

- Adding focuses the new row. Enter on a nonempty answer inserts the next row.
- Backspace on an empty row removes it and focuses a neighbor.
- Keep shortcuts optional and destructive changes recoverable.

For text input and single choice, put the optional feedback button between the field and the trash button and mark it with a dot once feedback is written. For choice exercises, put a slot about 6rem wide inside the field’s trailing edge for **Falsch** (neutral) or **Richtig** (`#14532D` on `#DCFCE7`). Use a round indicator for one correct option, square for several. Changing the label must not resize the field. Wrap the control below the text, still inside the field, when space runs out.

## Learning and feedback

Order exercises as follows: outlined muted type pill (0.75rem, bold) with contextual help, prompt or instruction, response controls, next action. Omit empty draft options and empty prompts. A formula or image alone counts as content. Hide authoring labels, solution marks and the answer key while answering.

**Focus, selection and correctness are independent.** A chosen answer has a checked input, lavender fill and accent border. Keyboard focus adds an outer ring. Only after checking does the response turn green or peach. Keep the choice recognizable, pair the result with accessible feedback and leave unchosen solutions neutral by default.

### Local self-check

Use the demo’s self-check flow only for activities that call for it. For graded or reviewer-led work, follow the [activity’s permissions](#review-and-submission) instead.

| State                 | Response and next action                                                                                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unanswered            | Neutral bar, **Überprüfen** disabled. Explain additional requirements near the input.                                                                                                                                                |
| Answering             | Editable, no correctness cues. Enable the action once eligible.                                                                                                                                                                      |
| Correct               | Lock the response. Replace the action with confirmation, e.g. **Genau richtig!**                                                                                                                                                     |
| Incorrect             | Keep the attempt visible and locked. Show encouraging feedback and **Nochmal probieren**. Retry clears the attempt and feedback.                                                                                                     |
| Submitted, not graded | For free text use **Abschicken**. Hide the bar until the answer is long enough, then slide it in from the bottom unless reduced motion is requested. Acknowledge receipt, e.g. **Danke für deine Antwort!** Never claim correctness. |

**Single-choice example:** For “Wie viel ist 2 + 3?”, the teacher marks `5` **Richtig**. The learner selects `4`. It stays lavender until checked, then turns peach with an incorrect indicator. `5` stays neutral. Retry restores two unselected rows and a disabled check action. Neither checking nor retrying changes the solution.

### Self-check action bar

- Anchor the bar to the bottom of the learner’s scroll area, even for short content. Keep it visible during scrolling and allow the last field to scroll fully above it.
- Use `#F5F5F5`, a 1px top divider and 20–24px vertical padding. Center one bold 1rem pill button with 8px vertical and 20px horizontal padding. Leave 8px between icon and label. Use muted gray fill when disabled.
- After checking, tint the bar to match the result. Place the message 12px above any remaining action and announce it with `role="status"`. If the focused action disappears, move focus to its replacement or the result.

### Review and submission

Follow the surrounding activity’s rules for submission, retry, hints and solution visibility. Keep permissions distinct:

- **Editing:** change the prompt, options and solution, never a learner’s attempt.
- **Answering:** interact with response controls, never the authored solution or grading tools.
- **Giving feedback:** keep the submission visible and read-only. Place reviewer controls and comments beside the response they address.
- **Viewing feedback:** show the submission and released feedback without reviewer controls. Offer another attempt only when permitted.

## Exercise patterns

### Single and multiple choice

Marking a single correct answer clears the previous one. Multiple choice allows independent toggles. Learners see stacked white, lightly raised rows with text on the left and a native radio or checkbox on the right. Make the whole row the label and hit target.

### Text input and free text

- **Text input:** list accepted variants under **Richtige Antworten** and explain matching rules. Give learners one full-width single-line field. Enter can check an eligible answer.
- **Free text:** let authors set a minimum character count and explain what zero means. Give learners a resizable multiline field with a right-aligned live count of missing or entered characters. Require nonempty text meeting the minimum.

### Gaps and image drag and drop

- **Fill in the blanks:** authors mark words in context. Show solutions as lavender inline marks. When learners type, an overlay below the gap at the cursor holds further correct answers as tags and, for numbers, an option to accept equivalent calculations. For learners, replace marks in the sentence with empty, individually labeled inputs or dashed drop slots about 6rem wide. Activating a chip fills the first empty slot.
- **Image drag and drop:** authors draw and move translucent zones, edit the selected zone’s title and answers in a lavender panel below, and control visibility. Scale zones with the image and preserve image detail through feedback. Learners can select a chip, then a target instead of dragging.
- **Both drag variants:** let authors add answers as removable tags that stay editable. Put distractors in a separate panel. Mix them with correct answers in one wrapping pool without revealing which are which. Keep order stable during an attempt. Activating a placed chip returns it to the pool. Provide keyboard and non-drag paths for placement, removal and zone editing.

### Interactive video

Authors select a timestamp on the timeline or list and edit the nested exercise and its opening and completion rules. For learners, pause the video and open the exercise in a bottom sheet over it. Reuse ordinary exercise controls. Show progress and distinguish **Weiter** from **Nochmal ansehen** for unfinished required tasks.

## Rich content across modes

Preserve reading order, hierarchy and mathematical meaning. Render the content itself for learners, not disabled editor widgets.

- **Boxes and spoilers:** thin rounded outline, pale header and white body. Replace the author’s type picker with a right-aligned icon and label. For spoilers, use a disclosure triangle and meaningful summary; expose expanded state.
- **Tables and code:** use semantic tables with a fine grid, bold tinted headers and top-aligned cells. Set code in monospace on a quiet neutral surface. Scroll wide content locally instead of widening the page.
- **Math:** edit inline or centered display formulas with compact actions floating above the selection. Typeset results without editing controls. Align equation chains at relation signs and separate operations with a vertical rule.
- **Media:** use compact thumbnail and source controls while editing. Group consecutive image cards under **Galerie**. For learners, show a horizontal, scrollable strip on a light tint. Preserve essential diagram details. Render responsive embeds at natural proportions (video 16:9, GeoGebra 4:3).

## Live preview and embedding

Preview uses the learner presentation with an isolated attempt. Author edits update the preview. Answering, retrying or resetting it must never change authored content or real submissions.

- **Workspace:** equal columns, white authoring on the left and warm off-white preview on the right, with a thin divider. Stack authoring above preview when the columns no longer fit (around 800px of available container width).
- **Header:** place the preview heading and a named circular reset button together above the phone, outside learner content. Reset only the preview attempt.
- **Phone:** center a recognizable phone, not a white card. Start with `width: 100%`, `max-width: 27rem`, `height: 42rem`, a `6px` dark gray (`#404040`) bezel and `2.5rem` corner radius. Preserve both decorative side buttons on the left, outside the focus order and accessibility tree.
- **Screen:** clip the white screen inside the rounded bezel. Scroll learner content inside the screen, not the frame or header. Use 24px side padding, 16px in narrow spaces. Keep the self-check bar at the screen bottom and video sheets within the screen.
- **Embedding:** adapt the device to available space without clipping controls or shrinking text. Keep the frame and its width constraints out of blocks and published content.

## Visual defaults

Use white reading surfaces, dark text, soft neutral borders and one blue-violet accent. Separate sections with space rather than wrapping every block in a card. Reserve strong fills for the next important action. Distinguish content types with labels and icons, not separate palettes.

Use [theme tokens](../src/editor/SerloEditor.module.css) by role, not nearest color. For example, use `--color-accent` for active controls and `--color-accent-subtle` for selected backgrounds.

| Role                | Default                          | Application                                                     |
| ------------------- | -------------------------------- | --------------------------------------------------------------- |
| Surface / subtle    | `#FFFFFF` / `#FAF8F7`            | Content and fields / preview workspace and chip pool            |
| Text / muted        | `#202020` / `#757575`            | Body and labels / hints and metadata                            |
| Border / emphasized | `#E5E5E5` / `#D4D4D4`            | Dividers and field outlines / focus-within without layout shift |
| Accent / lavender   | `#5364C8` / `#F4F4FF`            | Active controls and selection border / selected surface         |
| Primary / hover     | `#4C60BA` / `#3E4F9E`            | Filled button with white text and icon                          |
| Rich-content header | `#F3F6FD`                        | Boxes, disclosures and table headers                            |
| Correct             | `#F1FCE9` fill, `#B7DFA0` border | Checked response, not selection                                 |
| Incorrect           | `#FBF0E8` fill, `#ECC7AE` border | Checked response with a constructive next step                  |

Light borders and tints alone cannot identify controls, focus or feedback. Use recognizable controls, text or icons for meaning and a visible keyboard ring (default: 2px accent outline with 2–3px offset). Check contrast on the actual background, especially muted text on tints.

### Type, spacing and shape

- **Type:** Inclusive Sans, sans-serif fallback. Use 400 for content, 500 for small identifiers and 700 for labels and actions. Controls inherit the font. Use Latin Modern Math or a compatible math font for formulas.
- **Scale:** authoring labels 1rem bold, hints 0.875rem muted, editable text 1.125rem. Learner body, inputs and answers 1.25rem with 1.4–1.5 line height. Rich-text headings scale with context: 1.6em and 1.3em.
- **Spacing:** start with 0.5, 1, 1.5 and 2rem. Use 12px between answer rows, about 24px around prompts and 40–48px between independent blocks. Keep hints closer to their labels than to the next field.
- **Shape:** 8px radius for small elements, 12px for fields, answer cards and content boxes, 16px for larger panels. Use pills for learner badges and check actions, circles for compact icon actions.
- **Depth:** flat authoring fields, light shadow on learner answers (`0 2px 4px rgb(0 0 0 / 10%)`). Reserve deeper shadows for floating menus, sheets and dialogs.
- **Icons and motion:** Lucide outlines, typically 16px for tools and 20px beside actions. Use about 150ms for color transitions and 200ms for disclosure movement. Respect reduced motion.

## Browser review

Use the [gallery and browser test guide](E2E_TESTS.md). Compare affected views with the chosen reference in wide and narrow containers. Verify rendered DOM, computed styles and interactions.

- [ ] Key details match or departures are explained. For live preview, check the phone frame, internal scrolling, reset isolation and stacked layout.
- [ ] Teachers can discover common actions without hover, shortcuts or technical instructions. Empty, loading and error states give a useful next step where applicable.
- [ ] Keyboard and touch users can complete the same task. Controls have accessible names, visible focus and logical focus order. Dialogs contain focus and return it on close.
- [ ] Selection, disabled state, correctness and submission are distinguishable without color. Feedback reaches assistive technology.
- [ ] WCAG 2.2 AA contrast and target sizes hold: normally 4.5:1 for text, 3:1 for large text and necessary control indicators, 24 × 24 CSS px minimum targets subject to exceptions. Aim for 44px for frequent touch actions.
- [ ] Long labels, zoom, narrow panes and wrapped toolbars don’t clip content or hide actions. Focus changes don’t shift layout.
- [ ] Authoring, answering and feedback expose only their own controls. Where applicable, try an incorrect attempt, retry, success and preview reset.

## November demo index

Use only for patterns without an approved local example. **If the task doesn’t link or authorize the demo, ask before opening it.** Paths are relative to the [demo’s `src/` directory](../../2026-11-02-demo-version/src/). Read only relevant rows. For an exercise, pair author and learner files with shared styles.

| Pattern                                           | Files                                                                                         |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Theme, fields, rich content and exercise controls | `editor/styles.css`                                                                           |
| Workspace, phone, reset and learner styles        | `demo/App.tsx`, `demo/Preview.tsx`, `demo/styles.css`                                         |
| Standalone text, rich-text fields and toolbar     | `editor/content/index.tsx`, `editor/components/RichText.tsx`, `editor/components/Toolbar.tsx` |
| Static rich content and galleries                 | `editor/rich-text/static.ts`                                                                  |
| Badges, prompts, answer rows and check bar        | `editor/components/ExerciseBadge.tsx`, `editor/content/shared.tsx`, `demo/preview/shared.tsx` |
| Single and multiple choice                        | `editor/content/choice.tsx`, `demo/preview/choice.tsx`                                        |
| Text input and free text                          | `editor/content/text-input.tsx`, `editor/content/free-text.tsx`, `demo/preview/text.tsx`      |
| Typed and drag-and-drop gaps                      | `editor/content/blanks.tsx`, `demo/preview/blanks.tsx`                                        |
| Image drag and drop                               | `editor/content/image-drag-and-drop.tsx`, `demo/preview/image-drag-and-drop.tsx`              |
| Interactive video                                 | `editor/content/interactive-video.tsx`, `demo/preview/interactive-video.tsx`                  |
