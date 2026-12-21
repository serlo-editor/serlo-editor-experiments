# UX/UI review — Curriculum Editor Demo

I reviewed the running prototype at `localhost:3000`, including the document editor, metadata management, competency matrix, preview, JSON export, hierarchy editing, validation, and responsive layout.

**My main recommendation: Turn the prototype from a curriculum management application into a document editor that happens to understand curricula.**

The technical implementation already demonstrates quite impressive capabilities. The problem is that the interface exposes almost all of them simultaneously. Someone seeing the editor for the first time has to understand the underlying data model before appreciating what the editor can do.

I would reverse that relationship: **Make the document immediately understandable, then reveal the technical capabilities through interaction.**

I also created two alternative design sketches for comparison:

- [Interactive HTML mockups — try both layouts](file:///tmp/curriculum-ux.zVCqD7/layouts.html)
- [Printable PDF — both layouts](file:///tmp/curriculum-ux.zVCqD7/layouts.pdf)

The mockups let you change competency assignments and see them reflected in the matrix and preview. They are standalone design explorations; I haven't modified the existing experiment.

---

# 1. Rethink the purpose of the demo

## What the current prototype communicates

> Here is an application for managing curricula, including their structure, competencies, metadata, references, resources, vocabulary assignments, collaborative editing, alternative representations and serialization.

## What I would want it to communicate

> Here is a document editor in which you can edit structured content as naturally as ordinary text. The editor understands the meaning and relationships of the content.

That is a much stronger and easier-to-demonstrate proposition.

The curriculum should be the **example**, not necessarily the product being sold.

### The five things the audience should remember

1. **It feels like editing a document**, despite having a complex underlying data model.
2. **Content has structure.** Moving something updates dependent information automatically.
3. **Content has meaning.** Competencies can be connected to controlled vocabularies and external entities.
4. **One document supports multiple representations.** Changes in one representation appear in the others.
5. **The editor understands constraints.** It can calculate values, detect inconsistencies and undo changes.

Everything else should support these five messages or get out of their way.

---

# 2. What already works well

I would explicitly preserve these aspects.

| Existing feature                          | Why it is valuable                                          |
| ----------------------------------------- | ----------------------------------------------------------- |
| Realistic curriculum content              | Makes an abstract technical concept tangible.               |
| Left-hand outline                         | Immediately communicates document structure.                |
| Inline editable learning-area title       | Already feels document-oriented.                            |
| Automatically generated numbering         | Excellent demonstration of semantic structure.              |
| Competency matrix                         | Probably the most distinctive technical feature.            |
| Synchronized document, matrix and preview | Demonstrates separation of data and presentation.           |
| Metadata chips                            | Communicate that content has additional meaning.            |
| Automatic lesson-count validation         | Makes computed relationships understandable.                |
| Undo and redo                             | Encourages experimentation without fear.                    |
| Restrained blue-violet visual language    | Professional, calm and appropriate for educational content. |
| Existing preview typography               | A good starting point for the editing experience itself.    |

I especially like that the demo opens at **M7 4 – Kenngrößen von Daten**. It is a relatively simple learning area with three comprehensible competencies. That is a good starting point for the demonstration.

I wouldn't replace the visual identity. I would simplify its application.

---

# 3. The biggest UX problems I observed

These are based on the actual running prototype.

| Observation                                                                                          | Consequence                                                                  | Priority |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------- |
| Initial loading took approximately 8.6 seconds in my browser session.                                | The prototype makes a poor first impression before the demonstration starts. | 🔴       |
| At 1366 × 768, the first competency text starts about 525 pixels down the page.                      | Most of the first screen is application UI rather than editable content.     | 🔴       |
| Only one complete competency is visible initially.                                                   | It is difficult to understand the document as a whole.                       | 🔴       |
| Opening the first metadata editor increased the page height from 1,337 to 2,909 pixels.              | A secondary editing action more than doubles the document length.            | 🔴       |
| The first competency's metadata can appear three times simultaneously.                               | Selected values, removable chips and checkboxes repeat the same information. | 🔴       |
| Switching from M7 4 to the matrix opens at M7 1.1.                                                   | The user must search for the content they just edited.                       | 🔴       |
| The edited M7 4 competency was the 19th data row in the matrix.                                      | The strongest technical demonstration is unnecessarily difficult to perform. | 🔴       |
| Preview opens at the beginning of the entire curriculum.                                             | The effect of an edit isn't immediately visible.                             | 🔴       |
| Every competency has four permanent management buttons.                                              | Structural management competes with writing.                                 | 🟠       |
| Empty space is reserved for the rich-text toolbar above every competency.                            | Each text field looks unnecessarily large and somewhat unfinished.           | 🟠       |
| One long vocabulary label makes the matrix header approximately 163 pixels tall.                     | Very little space remains for the actual matrix.                             | 🟠       |
| At 390px width, the outline and header consume about 560px before the selected learning area begins. | The user has to scroll considerably before editing anything.                 | 🟠       |
| The interface displays technical information such as JSON, mock data, and local tabs prominently.    | The prototype feels more like a developer tool than an editor.               | 🟡       |

The most important observation is that **the complexity comes predominantly from the interface, not from the curriculum itself.**

---

# 4. My recommended overall design

## Option A — Document-first editing ⭐

This is the version I would choose for the demonstration.

```text
┌───────────────────────────────────────────────────────────────────────────┐
│ Mathematik 7 · Gymnasium       Dokument   Matrix   Vorschau    ↶  ↷  ⋯   │
├───────────────────────┬───────────────────────────────────────────────────┤
│                       │                                                   │
│ Gliederung            │  M7 4                                             │
│                       │  Kenngrößen von Daten                  8 Std.  ⋯  │
│ Grundlegende          │                                                   │
│ Kompetenzen           │  Kompetenzerwartungen                             │
│                       │                                                   │
│ ▸ 1 Terme             │  Die Schülerinnen und Schüler …                   │
│ ▸ 2 Geometrie         │                                                   │
│   3 Gleichungen       │  • bestimmen Minimum, Maximum, Median und         │
│ ▌ 4 Kenngrößen        │    Quartile einer Datenreihe und interpretieren  │
│   5 Kongruenz         │    die Kenngrößen im Sachzusammenhang.           │
│                       │                                                   │
│ + Lernbereich         │    [Modellieren] [Daten und Zufall]  + Zuordnung  │
│                       │                                                   │
│                       │  • stellen Daten mit Boxplots dar, lesen daraus   │
│                       │    Kenngrößen ab und vergleichen Verteilungen.    │
│                       │                                                   │
│                       │    [Argumentieren] [Darstellungen]   + Zuordnung  │
│                       │                                                   │
│                       │  • wählen geeignete Kenngrößen zum Vergleich      │
│                       │    von Datensätzen.                               │
│                       │                                                   │
│                       │    [Kommunizieren] [Daten und Zufall]             │
│                       │                                                   │
│                       │  + Kompetenz hinzufügen                           │
│                       │                                                   │
│                       │  ▸ Verweise und Materialien (3)                   │
└───────────────────────┴───────────────────────────────────────────────────┘
```

The main difference is that **the content looks like a document even while it is editable.**

- No permanent text-input boxes.
- No repeated competency labels.
- No permanent movement controls.
- No permanently visible parent-selection dropdown.
- No large metadata forms.
- No separation between reading and writing at the visual level.
- Rich-text tools appear when needed.
- Structural operations remain available through contextual menus.

This would substantially reduce the amount of explanation required during a presentation.

## Option B — Document with a contextual inspector

```text
┌───────────────────────────────────────────────────────────────────────────┐
│ Mathematik 7 · Gymnasium       Dokument   Matrix   Vorschau    ↶  ↷  ⋯   │
├──────────────────┬────────────────────────────────┬───────────────────────┤
│                  │                                │                       │
│ Gliederung       │ Kenngrößen von Daten           │ Zuordnungen         × │
│                  │                                │                       │
│ ▸ 1 Terme        │ Kompetenzerwartungen           │ Prozessbezogene       │
│ ▸ 2 Geometrie    │                                │ Kompetenzen           │
│   3 Gleichungen  │ Die Schülerinnen und Schüler … │                       │
│ ▌ 4 Kenngrößen   │                                │ ☐ Argumentieren       │
│   5 Kongruenz    │ ┌────────────────────────────┐ │ ☐ Probleme lösen      │
│                  │ │ • bestimmen Minimum,       │ │ ☑ Modellieren         │
│                  │ │   Maximum, Median und      │ │ ☐ Darstellungen       │
│                  │ │   Quartile …               │ │ ☑ Symbole & Formeln   │
│                  │ └────────────────────────────┘ │ ☐ Kommunizieren       │
│                  │                                │                       │
│                  │ • stellen Daten mit Boxplots … │ Gegenstandsbereiche   │
│                  │                                │                       │
│                  │ • wählen geeignete …           │ ☑ Daten und Zufall    │
│                  │                                │                       │
│                  │ + Kompetenz hinzufügen         │ ▸ Bildungsziele       │
│                  │                                │ ▸ Querverweise        │
│                  │                                │ ▸ Materialien         │
└──────────────────┴────────────────────────────────┴───────────────────────┘
```

The inspector appears only when editing assignments.

This is attractive if the audience is particularly interested in complex metadata management. It keeps the document stable while editing additional information and allows switching between competencies without repeatedly opening forms.

However, it introduces another UI concept and requires considerable screen width.

## Other possible approaches

| Approach                                       | Main advantage                                  | Main disadvantage                                      |
| ---------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------ |
| Current design                                 | All functionality is immediately accessible.    | Resembles a database form.                             |
| **A. Document-first with inline pickers**      | Minimal, approachable and easy to explain.      | Complex metadata needs careful progressive disclosure. |
| B. Contextual inspector                        | Excellent for repeated metadata editing.        | Three columns compete for space.                       |
| C. Dialog-based metadata editing               | Simple to implement and isolates complex tasks. | Temporarily separates metadata from the content.       |
| D. Continuous document with outline navigation | Feels closest to a conventional word processor. | More challenging selection and scrolling behavior.     |
| E. Split-screen document and live preview      | Makes synchronization extremely obvious.        | Duplicates the content and reduces writing space.      |

**I would implement A, with selected ideas from B for particularly complex reference pickers.**

I would not implement multiple configurable layouts for this prototype. Choose one.

---

# 5. Simplify the problem statement

I think this is where you can save the most implementation work while simultaneously improving the demonstration.

The current `SPEC.md` describes enough functionality for a fairly substantial curriculum editing application.

A technical proof of concept doesn't need to cover the entire domain.

## Features I would keep

| Feature                                  | Why it belongs in the demo                           |
| ---------------------------------------- | ---------------------------------------------------- |
| One realistic curriculum                 | Establishes credibility.                             |
| Learning areas and nested learning areas | Demonstrates recursive structures.                   |
| Competencies                             | Demonstrates independently editable semantic nodes.  |
| Inline rich text                         | Demonstrates rich-text slots.                        |
| Editable lesson count                    | Demonstrates primitive attributes.                   |
| Automatic numbering                      | Demonstrates computed properties.                    |
| Automatic lesson sums                    | Demonstrates relationships and validation.           |
| Two controlled vocabularies              | Demonstrates reusable structured metadata.           |
| One external reference type              | Demonstrates entity references.                      |
| Matrix                                   | Demonstrates alternative editing representations.    |
| Preview                                  | Demonstrates separation of editing and presentation. |
| Undo and redo                            | Makes the demo safe to explore.                      |
| JSON export                              | Useful technical evidence, but secondary.            |

## Features I would simplify

| Current feature                                                  | Suggested simplification                                          |
| ---------------------------------------------------------------- | ----------------------------------------------------------------- |
| Three different vocabulary categories                            | Demonstrate two.                                                  |
| Five metadata categories per competency                          | Expose two common categories and one optional reference category. |
| Multiple resource types and flags                                | One small collection of representative materials.                 |
| School type, subject and grade filters                           | One search field.                                                 |
| Resource type and flag filters                                   | Remove from the primary picker.                                   |
| Arbitrarily deep hierarchy editing                               | Support the model, demonstrate two levels.                        |
| Separate editing of every possible attribute                     | Make only representative attributes editable.                     |
| Detailed competency duplication controls                         | Place duplication inside a menu.                                  |
| Separate top-level JSON view                                     | Move into an advanced menu.                                       |
| Complete curriculum navigation in every view                     | Default to the selected learning area.                            |
| Multiple alternative matrix vocabularies                         | Start with one vocabulary.                                        |
| Full metadata management on both learning areas and competencies | Keep one strong example at each level.                            |

## Features I would remove from the primary demonstration

| Feature                                          | Reason                                                                |
| ------------------------------------------------ | --------------------------------------------------------------------- |
| Collaborative connection setup                   | Introduces unrelated infrastructure and reliability concerns.         |
| Local tab count                                  | Implementation detail, not a curriculum editing concern.              |
| Presence information when nobody else is editing | Provides no benefit to an individual presenter.                       |
| Detailed resource flags                          | Adds domain complexity without demonstrating a new technical concept. |
| Attachment handling                              | A separate problem from structured document editing.                  |
| Advanced faceted reference search                | Unnecessary for five or ten example entities.                         |
| Permanent hierarchy-management controls          | Distracts from writing.                                               |
| Permanent technical disclaimer                   | Can become a smaller information affordance.                          |
| Multiple ways to perform the same operation      | Makes the interface harder to explain.                                |
| Full mobile matrix optimization                  | Unnecessary if the presentation explicitly targets desktop browsers.  |

Removing a feature from the demonstration does not necessarily mean deleting its implementation.

**You can keep a sophisticated underlying data model while presenting a deliberately small editing surface.**

---

# 6. Detailed UI improvements

## 6.1 Header and application navigation

The header currently consumes approximately 159 pixels before the actual workspace starts.

I would aim for **one compact header of approximately 64–80 pixels**.

### Current structure

```text
LEHRPLANEDITOR

Mathematik 7 · Gymnasium                 Nur lokal · 1 Tab  Rückgängig  ↷

Dokument    Matrix    Vorschau    JSON

LehrplanPLUS als Vorlage für Gliederung und Zeitrichtwerte ...
```

### Suggested structure

```text
Mathematik 7 · Gymnasium   Beispieldaten ⓘ     Dokument  Matrix  Vorschau   ↶  ↷  ⋯
```

### Improvements

1. Remove the uppercase `LEHRPLANEDITOR` eyebrow.
2. Reduce the curriculum title slightly.
3. Put the navigation and title on the same row where space permits.
4. Keep `Dokument`, `Matrix` and `Vorschau` as the three main views.
5. Move JSON into an overflow menu.
6. Display undo and redo consistently as icon buttons with accessible names and tooltips.
7. Make the compact header sticky.
8. Remove `Nur lokal · 1 Tab` from the default interface.
9. Replace the prominent disclaimer with a small `Beispieldaten ⓘ` indicator.
10. Show the complete source attribution and mock-data explanation when opening that indicator.
11. Avoid multiple visual indicators for the active tab. A tinted background or underline is sufficient.
12. Clearly distinguish between application-level actions and content-level actions.
13. Keep controls in the same position when switching views.
14. Avoid introducing a save button if editing is intentionally immediate.
15. If changes are temporary, explain this explicitly in the demo information rather than implying permanent storage.

The overflow menu could be:

```text
⋯
────────────────────────────
  JSON anzeigen
  JSON herunterladen
────────────────────────────
  Beispieldaten und Quellen
  Demo zurücksetzen
```

Technical functionality remains accessible without dominating the interface.

---

## 6.2 Left sidebar and document outline

The outline is a good concept, but it currently displays a lot of text and repeated information.

### Current presentation

```text
M7 1 Terme mit Variablen
  M7 1.1 Aufstellen und Interpretieren von Termen
  M7 1.2 Umformen von Termen
M7 2 Geometrische Figuren: Symmetrie und Winkel
  M7 2.1 Achsen- und punktsymmetrische Figuren
  M7 2.2 Winkelbetrachtungen an Figuren
...
```

### Suggested presentation

```text
Gliederung

Grundlegende Kompetenzen

▸ 1   Terme mit Variablen
▸ 2   Geometrische Figuren
  3   Lineare Gleichungen
▌ 4   Kenngrößen von Daten
  5   Kongruenz und Dreiecke

+ Lernbereich
```

### Improvements

16. Remove the repeated `M7` prefix in the outline. The document title already establishes the context.
17. Use a separate, consistently aligned column for numbering.
18. Collapse unrelated branches initially.
19. Automatically expand the ancestors of the selected learning area.
20. Keep the selected learning area visible when navigating.
21. Use shortened navigation labels where appropriate while preserving full document titles.
22. Avoid truncating important titles without providing a way to read them fully.
23. Increase the vertical spacing between top-level learning areas slightly.
24. Make the entire row clickable.
25. Use subtle indentation rather than several competing hierarchy indicators.
26. Reserve the accent color for the selected item.
27. Keep the outline visible while scrolling through a long learning area.
28. Allow the sidebar to collapse for distraction-free writing and screen sharing.
29. Place structural actions in a contextual menu associated with the relevant outline entry.
30. Keep `+ Lernbereich` as a visible action, but make it quieter than the selected entry.
31. Avoid adding search unless the document becomes substantially larger.
32. Do not introduce additional navigation trees for competencies unless there is a demonstrated need.

### Suggested contextual menu

```text
4  Kenngrößen von Daten                ⋯

   Umbenennen
   Unterlernbereich hinzufügen
   Verschieben …
   ───────────────────────────
   Löschen
```

The outline should primarily be responsible for **navigation and structural editing**. The central document should primarily be responsible for **content editing**.

Currently, those responsibilities overlap too much.

---

## 6.3 Learning-area header

The existing learning-area header contains:

- An uppercase identifier.
- The title.
- A lesson-count label and input.
- Move-up and move-down buttons.
- A parent-selection dropdown.
- A delete button.

This is a lot of UI before reaching the actual content.

### Suggested design

```text
M7 4

Kenngrößen von Daten                       8 Std.  ⋯
```

Or even:

```text
4   Kenngrößen von Daten                   8 Std.  ⋯
```

### Improvements

33. Keep the title inline editable.
34. Make the lesson count look like a small editable document property.
35. Place the lesson count beside the heading on wide screens.
36. Replace `Unterrichtsstunden` with `Std.` where the meaning is clear.
37. Retain the full accessible label.
38. Remove the permanent `Einordnen unter` dropdown.
39. Remove the permanent movement buttons from this section.
40. Move the delete action into the overflow menu.
41. Only show information about the parent when there is a meaningful parent.
42. Use a breadcrumb for nested learning areas if necessary.
43. Align the section identifier, title and competency text consistently.
44. Show calculated totals close to the values involved rather than as an unrelated information line.
45. Remove unnecessary vertical space between the learning-area heading and its content.

For nested learning areas:

```text
1 Terme mit Variablen  /  1.2

Umformen von Termen                       24 Std.  ⋯
```

The hierarchy becomes easier to understand without showing a database-style parent picker.

---

# 7. Make competency editing feel like writing

**This is the most important visual redesign I would make.**

Currently, each competency consists of:

```text
Kompetenzerwartung 1                         ↑ ↓ ⧉ 🗑

┌──────────────────────────────────────────────────┐
│                                                  │
│ bestimmen Minimum, Maximum, Median und Quartile … │
└──────────────────────────────────────────────────┘

[Metadaten] [Metadaten] [Metadaten]

▸ Metadaten bearbeiten
────────────────────────────────────────────────────
```

The repeated label, toolbar space, border, management controls, metadata chips and disclosure make every competency feel like an individual form.

Instead:

```text
Die Schülerinnen und Schüler …

  • bestimmen Minimum, Maximum, Median und Quartile
    einer Datenreihe und interpretieren die
    Kenngrößen im Sachzusammenhang.

    [Modellieren] [Daten und Zufall]  + Zuordnung   ⋯
```

### When editing

```text
       ┌───────────┐
       │ B   I     │
       └───────────┘

  • bestimmen Minimum, Maximum, Median und Quartile
    einer Datenreihe und interpretieren die
    Kenngrößen im Sachzusammenhang.│

    [Modellieren] [Daten und Zufall]  + Zuordnung   ⋯
```

## Specific improvements

46. Replace repeated `Kompetenzerwartung 1`, `Kompetenzerwartung 2` labels with bullet points.
47. Preserve accessible labels for assistive technologies.
48. Remove the permanent border around every rich-text field.
49. Use a subtle background or outline when a field is focused.
50. Make the entire text area clickable.
51. Display formatting controls when the text is selected or focused.
52. Consider a floating formatting toolbar for this specific document editor.
53. Avoid reserving an entire empty toolbar row above every competency.
54. If retaining the existing field pattern, at least provide proper internal text padding.
55. Fix the two overlapping focus outlines currently visible during rich-text editing.
56. Use comfortable line spacing of approximately 1.5.
57. Keep a readable line length instead of stretching paragraphs indefinitely across wide screens.
58. Separate competencies using whitespace rather than horizontal rules and form boxes simultaneously.
59. Align bullets, text and associated metadata to establish clear ownership.
60. Use one contextual menu per competency instead of four permanent action buttons.
61. Keep `+ Kompetenz hinzufügen` visible at the bottom of the list.
62. Automatically focus newly created competencies. The existing editor already does this well.
63. Add a useful empty-field placeholder, such as `Kompetenz formulieren …`.
64. Consider Enter to create the next competency if that matches the intended list semantics.
65. Allow removing an empty competency using Backspace where this is unambiguous and undoable.
66. Keep structural keyboard shortcuts optional rather than required.
67. Make editing and preview share much more of their typography and layout.
68. Avoid visually treating every semantic node as a separate card.

I would aim for **all three example competencies to be visible simultaneously on a normal laptop screen**, ideally with their most important assignments.

That is a very useful design acceptance criterion.

### One deliberate departure from the existing design guide

The current `docs/DESIGN.md` recommends reserving toolbar space inside rich-text fields. That makes sense for conventional exercise-authoring forms.

For this document-oriented editor, I would reconsider that decision. Repeating the reserved toolbar space across every short competency creates a significant amount of visual noise.

The requirement worth preserving is that **focusing text must not cause the surrounding document to jump**. A floating toolbar can achieve that without permanently reserving space.

---

# 8. Radically simplify metadata editing

This is the largest interaction problem.

Currently, clicking `Metadaten bearbeiten` can expose:

- Prozessbezogene Kompetenzen
- Gegenstandsbereiche
- Übergreifende Bildungs- und Erziehungsziele
- Querverweise
- Servicematerialien
- Multiple search fields
- Multiple filter dropdowns
- Multiple scrolling lists
- Multiple repeated representations of selected entries

Opening one competency's metadata added approximately **1,572 pixels of vertical space** in my test.

That is more than two full laptop screens of additional UI.

## 8.1 Do not call it metadata

`Metadaten` is a technically accurate term, but it describes the implementation rather than the user's intention.

I would prefer:

| Current wording             | Alternative                                          |
| --------------------------- | ---------------------------------------------------- |
| Metadaten bearbeiten        | Zuordnungen bearbeiten                               |
| Metadaten hinzufügen        | Zuordnung hinzufügen                                 |
| Vokabular                   | Kategorie                                            |
| Reference Picker            | Querverweis hinzufügen                               |
| Resource Picker             | Material verknüpfen                                  |
| Kennzeichnung               | Merkmale                                             |
| Prozessbezogene Kompetenzen | Prozesskompetenzen, where domain terminology permits |

This is particularly important for a presentation to someone who is not familiar with the editor architecture.

## 8.2 Show only the most useful assignments

Instead of:

```text
[Mit symbolischen, formalen und technischen Elementen der Mathematik umgehen]
[Modellieren] [Daten und Zufall]

▸ Metadaten bearbeiten
```

Use:

```text
[Modellieren] [Daten und Zufall] [+1]   + Zuordnung
```

Or:

```text
Modellieren · Daten und Zufall · 1 weitere      Bearbeiten
```

### Improvements

69. Show a maximum of two or three assignments by default.
70. Prefer short display labels for constrained surfaces.
71. Preserve official terminology in the full picker.
72. Allow clicking an existing chip to edit the corresponding category.
73. Make the distinction between clickable chips and passive labels visually clear.
74. Show an additional-count indicator when necessary.
75. Avoid displaying five different metadata categories in one indistinguishable row.
76. Distinguish references and materials from classifications using recognizable icons or labels.
77. Keep metadata visually subordinate to the competency description.
78. Avoid using strong accent colors for every metadata value.
79. Do not repeat selected chip collections inside the expanded picker if checked entries already communicate selection.
80. Avoid displaying empty metadata rows when there are no assignments.

## 8.3 Replace the enormous form with a small contextual picker

For a competency, the primary interaction could be:

```text
[Modellieren] [Daten und Zufall]   + Zuordnung
                                   ┌─────────────────────────────┐
                                   │ Prozesskompetenzen        › │
                                   │ Gegenstandsbereiche       › │
                                   │ Bildungsziele             › │
                                   ├─────────────────────────────┤
                                   │ Querverweis hinzufügen     │
                                   │ Material verknüpfen        │
                                   └─────────────────────────────┘
```

Selecting a category opens just that category.

```text
┌──────────────────────────────────────────────────┐
│ Prozessbezogene Kompetenzen                      │
│                                                  │
│ ☐ Argumentieren          ☐ Probleme lösen        │
│ ☑ Modellieren           ☐ Darstellungen          │
│ ☑ Symbole & Formeln     ☐ Kommunizieren          │
│                                                  │
│                                           Fertig │
└──────────────────────────────────────────────────┘
```

For the proof of concept, I would even consider displaying the two primary categories directly:

```text
┌──────────────────────────────────────────────────────────┐
│ Prozessbezogene Kompetenzen                              │
│                                                          │
│ ☐ Argumentieren    ☐ Probleme lösen    ☑ Modellieren     │
│ ☐ Darstellungen    ☑ Symbole & Formeln ☐ Kommunizieren   │
│                                                          │
│ Gegenstandsbereiche                                      │
│                                                          │
│ ☐ Zahlen und Operationen       ☐ Größen und Messen      │
│ ☐ Raum und Form                ☐ Muster und Strukturen  │
│ ☑ Daten und Zufall                                       │
│                                                          │
│                                                   Fertig │
└──────────────────────────────────────────────────────────┘
```

This already demonstrates reusable controlled vocabularies, multiple selection, different categories and live updates.

No further complexity is needed to show the concept.

### Additional picker improvements

81. Use two or three columns for short vocabulary lists on wide screens.
82. Make the entire checkbox row clickable.
83. Avoid search fields for lists with only five or six entries.
84. Highlight selected rows subtly.
85. Keep a clear distinction between selection and keyboard focus.
86. Apply changes immediately, consistent with the document editor.
87. Use `Fertig` to close the picker rather than introducing an additional save operation.
88. Support Escape to close and return focus to the initiating control.
89. Open only one competency picker at a time.
90. Keep the edited competency visible while its assignments are changed.
91. Avoid pushing unrelated competencies several screens away.
92. Keep the picker inside the visible workspace whenever possible.
93. Use one scrolling region instead of nested scrolling lists where practical.
94. Do not require all metadata categories to share the same visual treatment.
95. Keep the common workflow simple even if the underlying picker components are generic.

---

# 9. Simplify references and materials

The current reference picker has a search field and three filters for what is currently a very small demonstration dataset.

The resource picker has a search field and two additional filters for three example resources.

The interface is preparing for scale that the demonstration doesn't need.

## Suggested reference picker

```text
┌──────────────────────────────────────────────────────────┐
│ Querverweis hinzufügen                              ×    │
│                                                          │
│ 🔍 Lehrplan durchsuchen …                                │
│                                                          │
│ ☐ Prozentrechnung                                        │
│   Mathematik · Jahrgangsstufe 6                           │
│                                                          │
│ ☐ Funktionale Zusammenhänge                              │
│   Mathematik · Jahrgangsstufe 8                           │
│                                                          │
│ ☑ Karten und Klimadiagramme auswerten                    │
│   Geographie · Jahrgangsstufe 7                          │
│                                                          │
│ ☐ Daten strukturieren und auswerten                      │
│   Informatik · Jahrgangsstufe 7                          │
│                                                          │
│                                                   Fertig │
└──────────────────────────────────────────────────────────┘
```

### Improvements

96. Remove visible filters for small example datasets.
97. Let text search match titles, subjects and grades.
98. Only introduce filters later if data volume makes them necessary.
99. Show a meaningful title and concise context for every reference.
100.  Remove repeated `Mock` qualifiers from every search result when the entire demo is already labeled as containing example data.
101.  Clearly identify external references in the document.
102.  Use a link icon for cross-references and a file icon for resources.
103.  Allow unlinking without suggesting that the referenced entity itself will be deleted.
104.  Display unresolved references with a clear warning and recovery action.
105.  Avoid showing attachment management in the main workflow.
106.  Prefer three compelling example references over thirty generic ones.
107.  Choose references that visibly demonstrate relationships between different subjects.
108.  Use the same basic interaction for linking resources and curriculum references.
109.  Consider combining both under `Verknüpfungen` if separate categories aren't necessary for the presentation.

A particularly convincing demo example would be linking the statistics competency to:

> **Geographie 7 – Karten und Klimadiagramme auswerten**

That communicates the value of structured external references better than explaining how five filter dropdowns work.

---

# 10. Make the competency matrix the highlight of the demonstration

I would absolutely keep the matrix.

**It is the feature that most clearly demonstrates why this editor is more than a rich-text editor.**

However, I would change its scope and presentation significantly.

## Current problem

You edit a competency in `M7 4`, switch to `Matrix`, and the matrix starts with `M7 1.1`.

Although the synchronization works, the user must find the competency again.

This makes the most compelling interaction feel disconnected.

## Suggested default matrix

```text
Kompetenzmatrix

Kenngrößen von Daten ▾              Prozesskompetenzen ▾

                                          Darstel-  Symbole &
                       Argument. Modell.  lungen    Formeln   Komm.
───────────────────────────────────────────────────────────────────
Minimum, Maximum
und Median bestimmen       ☐       ☑        ☐        ☑        ☐

Boxplots interpretieren    ☑       ☐        ☑        ☐        ☐

Kenngrößen vergleichen     ☑       ☐        ☐        ☐        ☑
───────────────────────────────────────────────────────────────────

Alle Lernbereiche anzeigen
```

The same three competencies are immediately recognizable.

## Improvements

110. Open the matrix at the currently selected learning area.
111. Preserve the active competency when switching views.
112. Briefly emphasize the corresponding matrix row.
113. Provide an optional `Alle Lernbereiche` view.
114. Allow clicking a row title to return to the corresponding document competency.
115. Shorten long column labels while keeping the official full wording accessible.
116. Add a vocabulary abbreviation legend if needed.
117. Avoid a 163px-tall table header caused by one long label.
118. Keep column headers sticky.
119. Keep the first column visible when scrolling horizontally.
120. Use consistent row heights where possible.
121. Remove repeated `M7 4` labels from every row when already scoped to a single learning area.
122. Use shorter identifying text in the matrix, with full descriptions available on demand.
123. Make the whole checkbox cell clickable.
124. Highlight the current row on focus or hover.
125. Consider highlighting the current column subtly during interaction.
126. Make changes immediately visible without requiring saving.
127. Preserve matrix scroll position when switching back and forth.
128. Ensure a checkbox change is undoable.
129. Replace the technical `Vokabular` label with `Kategorie` or simply display the category selector.
130. Avoid nested vertical scrollbars where possible.
131. If showing the entire curriculum, group rows under learning-area headers.
132. Keep existing competency order consistent between the document and matrix.
133. Avoid introducing matrix-specific editing concepts that don't exist in the document.

### Example shortened vocabulary labels

| Official label                                                              | Compact matrix label |
| --------------------------------------------------------------------------- | -------------------- |
| Argumentieren                                                               | Argumentieren        |
| Probleme lösen                                                              | Probleme lösen       |
| Modellieren                                                                 | Modellieren          |
| Darstellungen verwenden                                                     | Darstellungen        |
| Mit symbolischen, formalen und technischen Elementen der Mathematik umgehen | Symbole & Formeln    |
| Kommunizieren                                                               | Kommunizieren        |

The shortened labels should be treated as presentation aliases, not changes to the underlying controlled vocabulary.

## The ideal interaction

```text
DOKUMENT

[Modellieren] [Daten und Zufall]

              ↓ Wechsel zur Matrix

MATRIX

Argumentieren    Modellieren
     ☐                ☑

              ↓ Argumentieren auswählen

Argumentieren    Modellieren
     ☑                ☑

              ↓ Zurück zum Dokument

DOKUMENT

[Argumentieren] [Modellieren] [Daten und Zufall]
```

The presenter should be able to demonstrate this entire flow in approximately ten seconds, without scrolling or explaining where to look.

---

# 11. Improve the preview

The existing preview is already considerably closer to the document-oriented experience I would like to see in the editor.

It has recognizable headings, bullet lists, readable typography and fewer controls.

I would actually use it as the starting point for redesigning the document editor.

## Improvements

134. Open the preview at the currently selected learning area.
135. Retain access to the full curriculum.
136. Preserve the selected competency when switching views.
137. Keep the outline available for preview navigation, potentially collapsible.
138. Remove editing controls completely from the preview.
139. Consider moving undo and redo out of the preview header to reinforce its read-only nature.
140. Make the visual differences between editing and preview intentional rather than structural.
141. Avoid repeating `Zuordnungen und Materialien` underneath every single competency when unnecessary.
142. Provide one optional `Zuordnungen anzeigen` toggle for the entire preview.
143. Only display disclosures when there is meaningful content to show.
144. Distinguish learning-area metadata from competency metadata.
145. Make external references recognizable as links.
146. Improve visual differentiation between different levels of nested learning areas.
147. Avoid overly deep indentation for recursive sections.
148. Keep lesson counts close to their headings.
149. Provide readable spacing between major sections without excessive horizontal separators.
150. Preserve reading position when returning to the editor.

### A particularly important simplification

Instead of:

```text
• Kompetenz A
  ▸ Zuordnungen und Materialien

• Kompetenz B
  ▸ Zuordnungen und Materialien

• Kompetenz C
  ▸ Zuordnungen und Materialien

▸ Zuordnungen und Materialien
```

Consider:

```text
Kenngrößen von Daten                8 Std.

☐ Zuordnungen anzeigen

Die Schülerinnen und Schüler …

• Kompetenz A
• Kompetenz B
• Kompetenz C

Verweise und Materialien
...
```

The repeated disclosure controls currently consume a considerable amount of visual attention in what should be the quietest view.

---

# 12. Simplify structural editing

The existing structural editing functionality is useful, but it is unnecessarily prominent.

The most common action in a curriculum editor will probably be editing content, not moving an entire learning area to another parent.

## Recommended interaction

```text
Kenngrößen von Daten                       8 Std.   ⋯

                                           ┌────────────────────────┐
                                           │ Unterlernbereich       │
                                           │ hinzufügen             │
                                           ├────────────────────────┤
                                           │ Nach oben              │
                                           │ Nach unten             │
                                           │ Verschieben …          │
                                           ├────────────────────────┤
                                           │ Löschen                │
                                           └────────────────────────┘
```

When choosing `Verschieben …`:

```text
┌───────────────────────────────────────────────┐
│ Lernbereich verschieben                       │
│                                               │
│ Kenngrößen von Daten                          │
│                                               │
│ Neuer Ort                                     │
│                                               │
│ ◉ Fachlehrplan                                │
│ ○ Terme mit Variablen                         │
│ ○ Geometrische Figuren                        │
│ ○ Lineare Gleichungen                         │
│ ○ Kongruenz und Dreiecke                      │
│                                               │
│                     Abbrechen   Verschieben   │
└───────────────────────────────────────────────┘
```

## Improvements

151. Remove permanent hierarchy controls from the writing surface.
152. Group structural operations into a consistent contextual menu.
153. Keep movement accessible without drag-and-drop.
154. Do not implement elaborate drag-and-drop if it is not already needed.
155. If drag-and-drop is supported, use a small handle rather than making the entire text draggable.
156. Indicate the destination clearly before committing a move.
157. Automatically expand the new parent after moving.
158. Keep the moved node selected.
159. Briefly highlight updated numbering.
160. Make recalculated lesson totals visible.
161. Prevent invalid destinations rather than relying on error messages afterward.
162. Explain the consequences of deleting a learning area that contains children.
163. Use undo for lightweight destructive operations.
164. Make it clear that moving a node preserves its content and metadata.
165. Keep competency-specific operations separate from learning-area operations.
166. Use the same menu order and terminology throughout.

### What I would demonstrate

Move a learning area and show:

- Its number changes.
- The outline updates.
- The content remains unchanged.
- The metadata remains unchanged.
- The lesson sum updates.
- Undo restores the previous document.

That is a strong demonstration of the underlying editor architecture without explaining node IDs, Yjs records or storage structures.

---

# 13. Make validation more understandable

The current validation works. I changed the lesson count of `Terme mit Variablen` from 37 to 38, and the editor correctly displayed:

> Summe der Unterlernbereiche: 37 Std. · Abweichung zum Zeitrichtwert (38 Std.)

This is accurate, but it requires the user to calculate and interpret the discrepancy.

I would turn this into a more directly understandable interaction.

## Consistent state

```text
Terme mit Variablen                            37 Std.

  Aufstellen und Interpretieren von Termen     13 Std.
  Umformen von Termen                          24 Std.
                                              ───────
                                        Summe  37 Std.
```

## Inconsistent state

```text
Terme mit Variablen                            38 Std.

  Aufstellen und Interpretieren von Termen     13 Std.
  Umformen von Termen                          24 Std.
                                              ───────
                                        Summe  37 Std.

  ⚠ 1 Unterrichtsstunde ist noch nicht zugeordnet.

    [Zeitrichtwert auf 37 Std. anpassen]
```

## Improvements

167. Show individual child lesson counts alongside their titles.
168. Align lesson counts vertically to make comparison easy.
169. Display the difference, not just both totals.
170. Use a warning icon and restrained amber styling when values differ.
171. Distinguish warnings from invalid document states.
172. Do not block unrelated editing for a noncritical mismatch.
173. Show the warning close to the relevant values.
174. Provide a one-click correction where the intended correction is unambiguous.
175. Do not silently overwrite an explicitly entered parent value.
176. Allow the user to correct child values instead.
177. Avoid displaying a large success message when the document is valid.
178. Give missing references a human-readable explanation.
179. Avoid showing schema terminology in validation messages.
180. Keep validation messages concise enough to read during a presentation.

This is another excellent technical demonstration because it makes the difference between a text editor and a structured editor very concrete.

---

# 14. Rethink JSON as a developer demonstration

I wouldn't remove JSON entirely.

For a technical audience, it provides useful evidence that the underlying document is structured and serializable.

However, the current JSON view starts with the entire curriculum, including identifiers and deeply nested rich-text structures. It takes some work to find the content that was just changed.

## Suggested approach

Move it into the overflow menu:

```text
⋯ → Daten anzeigen
```

Then show the selected learning area or competency first.

```json
{
  "id": "competency-42",
  "description": { "type": "doc", "content": ["…"] },
  "processCompetencyIds": ["argumentieren", "modellieren"],
  "contentDomainIds": ["daten-und-zufall"]
}
```

The above is an illustrative simplified representation rather than the existing exact export format.

## Improvements

181. Default to the currently selected entity.
182. Allow switching to the entire curriculum.
183. Add syntax highlighting.
184. Allow expanding and collapsing nested objects.
185. Collapse rich-text internals initially if the purpose is demonstrating metadata.
186. Add a copy action.
187. Retain the existing JSON download functionality.
188. Avoid horizontal overflow for long text values.
189. Consider emphasizing changed properties momentarily.
190. Make it easy to compare the visible editor content with its structured representation.

One particularly effective technical demonstration would be to move a competency and show that its identifier and metadata remain stable while its position changes.

However, this should be an optional final step, not part of the default editing interface.

---

# 15. Visual design improvements

The current visual design is fundamentally appropriate. I would refine it rather than redesign it from scratch.

## Typography

191. Continue using Inclusive Sans.
192. Establish a smaller and more consistent type hierarchy.
193. Reduce the number of uppercase labels.
194. Use bold primarily for headings, not every secondary action.
195. Increase the prominence of actual competency text relative to labels.
196. Use approximately 17–18px body text on desktop.
197. Use 14–15px for supporting information where readable.
198. Avoid tiny text for important assignments.
199. Use a line height around 1.45–1.6 for paragraphs.
200. Avoid excessively long lines.

A possible hierarchy:

| Element                | Suggested size |
| ---------------------- | -------------: |
| Application title      |        20–22px |
| Learning-area heading  |        28–32px |
| Section heading        |        18–20px |
| Competency description |        17–18px |
| Standard controls      |        14–16px |
| Secondary information  |           14px |
| Compact chips          |        13–14px |

## Spacing

201. Use a consistent spacing scale.
202. Reduce the top application padding.
203. Use more whitespace between semantic groups than between related controls.
204. Remove excessive whitespace inside inactive text fields.
205. Give actual text proper internal padding when an editing border is visible.
206. Eliminate sections containing only an empty heading and a large add button.
207. Keep metadata close to its associated competency.
208. Avoid placing several different kinds of separators around the same content.
209. Maintain a consistent left edge for document headings and paragraphs.
210. Use a central reading width that supports presentation on a projector.

## Colors

211. Retain the blue-violet accent.
212. Use it primarily for selections, active controls and intentional actions.
213. Reduce the number of blue-looking elements that are not interactive.
214. Give passive metadata a more neutral background.
215. Keep main document text dark and high contrast.
216. Use a subtle neutral sidebar background.
217. Reserve warning colors for actual inconsistencies.
218. Use red for destructive actions only when their destructive meaning is relevant.
219. Avoid separate colors for every metadata category unless users genuinely benefit from distinguishing them.
220. Ensure meaningful states remain understandable without color.

## Buttons and icons

221. Reduce the number of permanent outlined icon buttons.
222. Prefer unboxed icons for secondary toolbar actions.
223. Use one or two clearly identifiable primary actions.
224. Keep labels for important and unfamiliar actions.
225. Use consistent button sizes.
226. Increase the hit areas of frequently used controls.
227. Provide accessible names and tooltips for icon-only buttons.
228. Avoid exposing destructive actions beside routine editing actions.
229. Use the same icon for the same operation everywhere.
230. Avoid relying exclusively on hover to discover functionality.

**The visual benchmark should be a well-typeset curriculum document with a few editing affordances, rather than a collection of well-styled form fields.**

---

# 16. Loading, reliability and demonstration safety

For a prototype that will be presented to someone else, these are higher priority than many conventional product features.

## 16.1 Eliminate unnecessary startup waiting

In my session, the editor displayed:

```text
Lehrplan wird geladen …
```

for approximately 8.6 seconds before opening in local mode.

This is consistent with the documented eight-second synchronization fallback.

I would strongly recommend a dedicated local demonstration configuration that starts immediately with prepared data.

```text
Open demo
    ↓
Show prepared curriculum immediately
    ↓
Ready to edit
```

If collaboration is not part of the presentation, there is no reason to wait for collaboration infrastructure.

## 16.2 Add a reliable reset action

This would be one of my highest-priority additions.

```text
⋯ → Demo zurücksetzen
```

It should restore:

- The original example curriculum.
- The original learning-area order.
- Original competencies and metadata.
- Original lesson counts.
- The selected `M7 4` learning area.
- The document view.
- A predictable scroll position.
- A clean undo history.

If collaboration is enabled, resetting should operate on an isolated demo session rather than unexpectedly resetting another participant's document.

## Additional reliability improvements

231. Make the primary demonstration fully usable offline.
232. Avoid requiring external services to load example data.
233. Keep mock data deterministic.
234. Make it possible to repeat the presentation several times without manual cleanup.
235. Ensure unexpected reloads have predictable behavior.
236. Clearly distinguish temporary demonstration data from permanently stored content.
237. Ensure that errors do not replace the entire editing surface unnecessarily.
238. Keep undo accessible during the demonstration.
239. Avoid automatic changes to selection when someone switches views.
240. Prepare a known-good document state for each presentation.
241. Avoid unnecessary confirmation dialogs during ordinary editing.
242. Do not require login, account creation or setup.
243. Use locally available fonts and assets where practical.
244. Ensure the demo remains understandable without a network connection.
245. Test the actual screen resolution and zoom level intended for the presentation.

## Should collaboration remain?

The current specification explicitly excludes collaborative editing, but the prototype already supports it.

This is technically interesting, but I would treat it as a **separate optional demonstration**.

A presentation can easily become:

> Look, you can collaboratively edit a document.

instead of:

> Look, this editor understands complex semantic documents.

Both are valuable capabilities, but they are different stories.

I would default to a local, immediate, predictable experience. Enable collaboration only when you intentionally want to demonstrate it.

---

# 17. Responsive design and accessibility

I would not invest heavily in a fully optimized mobile curriculum-management experience for this proof of concept.

However, the current narrow layout should be simplified because it also affects browser zoom, small laptops and screen sharing.

## Mobile layout

At 390px width, the current application shows the header, wrapped tabs, disclaimer and a large independently scrollable outline before reaching the selected learning area.

Instead:

```text
┌─────────────────────────────────┐
│ ☰  Mathematik 7          ↶  ⋯   │
├─────────────────────────────────┤
│ Dokument   Matrix    Vorschau   │
├─────────────────────────────────┤
│                                 │
│ 4  Kenngrößen von Daten         │
│    8 Std.                       │
│                                 │
│ Kompetenzerwartungen            │
│                                 │
│ Die Schülerinnen und Schüler …  │
│                                 │
│ • bestimmen Minimum, Maximum,   │
│   Median und Quartile einer     │
│   Datenreihe …                  │
│                                 │
│   [Modellieren] [+2]            │
│                                 │
│ • stellen Daten mit Boxplots …  │
└─────────────────────────────────┘
```

### Improvements

246. Replace the permanently visible mobile outline with a drawer.
247. Keep navigation on one line where possible.
248. Remove JSON from mobile primary navigation.
249. Avoid displaying the full technical disclaimer on every view.
250. Open complex pickers as sheets or dialogs in narrow layouts.
251. Ensure text fields do not overflow the screen.
252. Keep long controlled vocabulary labels readable.
253. Allow the matrix to scroll horizontally within its own area.
254. Preserve row context during horizontal scrolling.
255. Consider a simpler list-based matrix representation only if mobile usage becomes an actual requirement.

## Accessibility

256. Ensure every interaction is available using the keyboard.
257. Preserve visible focus indicators without duplicate outlines.
258. Make metadata disclosure controls announce expanded and collapsed states.
259. Maintain a logical tab order.
260. Keep keyboard focus near the edited item after closing a picker.
261. Ensure structural editing remains possible without dragging.
262. Give icon actions context-specific accessible names.
263. Keep destructive changes recoverable.
264. Make validation messages accessible to assistive technologies.
265. Ensure checkbox labels identify the corresponding competency and vocabulary entry in the matrix.
266. Give focused and selected elements visually distinct states.
267. Avoid relying on color alone for warnings.
268. Respect reduced-motion preferences.
269. Provide sufficient contrast for subtle metadata on tinted backgrounds.
270. Verify that the editor remains usable at 125%, 150% and 200% browser zoom.

Several of these are existing requirements in the local design guide. The important part is maintaining them while simplifying the interface.

---

# 18. What I would explicitly NOT implement

Because this is a proof of concept, I would resist the temptation to add features that make the application look more complete but obscure the core demonstration.

I would avoid:

- A dashboard.
- A landing page.
- A curriculum selection screen.
- User profiles.
- Permissions.
- Authentication.
- Publication workflows.
- Version history.
- Comment threads.
- Change tracking.
- Approval processes.
- AI-assisted competency generation.
- A full resource management system.
- Vocabulary administration.
- Import wizards.
- Advanced search and filtering.
- Configurable workspaces.
- Customizable toolbars.
- Dark mode.
- Multiple visual themes.
- A complete curriculum management backend.
- Complex drag-and-drop animations.
- A detailed onboarding tour.
- Keyboard shortcut configuration.
- Full mobile editing parity.
- Advanced PDF generation.
- A custom design system for this experiment.

Some of these would be worthwhile for a real product. None is necessary to validate the core technical concept.

---

# 19. How I would present the prototype

I would prepare a short, repeatable demonstration that takes approximately three minutes.

## Scene 1 — It is a document

**Duration: 20 seconds**

Open the editor at `M7 4 – Kenngrößen von Daten`.

The audience sees three naturally formatted competency descriptions.

> This looks like a curriculum document. I can directly edit its content.

Change a few words. Apply bold formatting to `Median`.

**Technical capability demonstrated:** Rich-text content inside semantic document nodes.

---

## Scene 2 — The editor understands meaning

**Duration: 30 seconds**

Open the assignment picker for the first competency.

Add `Argumentieren`.

The chip appears below the competency.

> These aren't free-form tags. They refer to a separately defined controlled vocabulary.

**Technical capability demonstrated:** Typed references and reusable metadata editing.

---

## Scene 3 — One document, multiple representations

**Duration: 30 seconds**

Switch to the matrix.

The same three competencies are immediately visible. The `Argumentieren` checkbox is already checked.

Change another assignment.

Return to the document and show the updated chip.

> This isn't an exported copy. Both views edit the same underlying document.

**Technical capability demonstrated:** Synchronized alternative editing representations.

This should be the highlight of the presentation.

---

## Scene 4 — Structure has consequences

**Duration: 35 seconds**

Navigate to `Terme mit Variablen`.

Show:

```text
13 Std. + 24 Std. = 37 Std.
```

Change a child lesson count.

Show the resulting difference.

Move a learning area and demonstrate automatic numbering.

Undo.

> The editor understands relationships between content elements and automatically updates derived information.

**Technical capability demonstrated:** Recursive nodes, computed attributes, validation and undo.

---

## Scene 5 — Content connects to external information

**Duration: 20 seconds**

Link a competency to the geography curriculum's climate-diagram competency.

> Content can reference external entities without copying their data into the document.

**Technical capability demonstrated:** External entity references.

---

## Scene 6 — The same content can be presented differently

**Duration: 20 seconds**

Open the preview at the currently selected learning area.

Show the edited competency without editor UI.

> What is stored is structured content, not a particular visual representation.

**Technical capability demonstrated:** Separation of document data and presentation.

---

## Optional Scene 7 — Show the technical model

**Duration: 25 seconds**

Open JSON for the selected competency.

Show its identifier, rich text and reference IDs.

> This is the data behind everything you have just seen.

Stop here.

I would not explain the underlying storage model unless the audience asks.

---

# 20. Proposed simplified problem statement

If I were rewriting `SPEC.md` specifically for this presentation, I would reduce the problem statement to something like the following.

> ## Technischer Demonstrator: Strukturierte Lehrplanbearbeitung
>
> Ziel ist ein interaktiver, dokumentorientierter Editor, der am Beispiel eines bayerischen Mathematiklehrplans zeigt, wie komplexe strukturierte Inhalte einfach bearbeitet werden können.
>
> Der Demonstrator soll sich wie die Arbeit an einem gewöhnlichen Dokument anfühlen. Die zugrunde liegende semantische Struktur wird nur dort sichtbar, wo sie den Bearbeitungsprozess unterstützt.
>
> Der Demonstrator zeigt exemplarisch:
>
> 1. Die Bearbeitung hierarchisch strukturierter Dokumente mit automatisch abgeleiteter Gliederungsnummerierung.
> 2. Die direkte Bearbeitung von Kompetenzbeschreibungen als formatierten Text.
> 3. Die Zuordnung von Kompetenzen zu kontrollierten Vokabularen.
> 4. Die Verknüpfung von Inhalten mit externen Entitäten.
> 5. Die automatische Berechnung und Überprüfung abhängiger Dokumenteigenschaften.
> 6. Die Bearbeitung desselben Dokumentzustands über unterschiedliche Benutzeroberflächen.
> 7. Die Darstellung des Dokuments als nicht bearbeitbare Vorschau und als strukturierte JSON-Daten.
>
> Als Beispieldaten dient ein vorbereiteter Fachlehrplan für Mathematik der Jahrgangsstufe 7. Die Beispieldaten müssen realistisch, aber nicht vollständig oder amtlich verbindlich sein.
>
> Der Demonstrator soll lokal, ohne Einrichtung und unabhängig von externen Diensten funktionieren. Der Ausgangszustand muss jederzeit wiederherstellbar sein.
>
> Nicht Ziel ist die Entwicklung eines vollständigen Lehrplanmanagementsystems. Fachliche Vollständigkeit, umfassende Verwaltungsfunktionen und produktionsreife Infrastruktur sind nicht Bestandteil des Demonstrators.

This is enough to justify all the interesting technical work without committing to a complete domain-specific application.

---

# 21. Suggested implementation priorities

I would not implement all 270 suggestions individually. Many are small consequences of a few larger design decisions.

## P0 — Before showing the prototype to somebody

| Change                                                     | UX impact | Relative effort |
| ---------------------------------------------------------- | --------- | --------------- |
| Eliminate startup synchronization delay for the local demo | Very high | Small–medium    |
| Open matrix at selected learning area                      | Very high | Small–medium    |
| Open preview at selected learning area                     | Very high | Small–medium    |
| Replace enormous metadata expansion with focused pickers   | Very high | Medium          |
| Remove repeated competency form styling                    | Very high | Medium          |
| Reduce permanent management controls                       | Very high | Small–medium    |
| Add a reliable demo reset                                  | Very high | Medium          |
| Compact the application header                             | High      | Small           |
| Move JSON into an overflow menu                            | High      | Small           |
| Collapse unrelated outline branches                        | High      | Small           |
| Improve rich-text padding and focus styling                | High      | Small           |

## P1 — Make the demonstration particularly convincing

| Change                                             | UX impact   | Relative effort |
| -------------------------------------------------- | ----------- | --------------- |
| Shorten matrix labels                              | High        | Small           |
| Preserve active competency across views            | High        | Medium          |
| Improve lesson-count validation feedback           | High        | Small–medium    |
| Display child lesson counts alongside titles       | High        | Small           |
| Replace technical terminology                      | Medium–high | Small           |
| Simplify reference search                          | Medium–high | Small           |
| Make metadata chips directly editable              | High        | Medium          |
| Move hierarchy operations into contextual menus    | High        | Medium          |
| Keep header and outline available during scrolling | High        | Small–medium    |
| Align editor and preview typography                | High        | Medium          |

## P2 — Polish if time permits

- Improved responsive navigation.
- More refined keyboard interactions.
- A selected-node JSON inspector.
- Additional empty states.
- More subtle visual feedback for structural changes.
- Better metadata grouping.
- Improved disclosure behavior.
- Optional collaboration demonstration.

## P3 — Explicitly defer

- Production infrastructure.
- Advanced management features.
- Full curriculum-domain coverage.
- Complete resource administration.
- Advanced customization.
- Additional document types.

---

# 22. Acceptance criteria for a successful redesign

Instead of measuring the number of supported features, I would measure whether someone can understand and operate the demonstration.

| Criterion                                   | Target                                                                      |
| ------------------------------------------- | --------------------------------------------------------------------------- |
| Time until the local demo is editable       | Under 1 second on the presentation machine                                  |
| First competency visible                    | Without scrolling                                                           |
| Competencies visible at 1366 × 768          | All three example competencies, ideally including their primary assignments |
| Common competency editing                   | One click                                                                   |
| Assigning a competency category             | Two or three clicks                                                         |
| Opening a metadata picker                   | Does not add multiple screens of content                                    |
| Switching to the corresponding matrix       | One click, no searching                                                     |
| Returning to the edited competency          | One click                                                                   |
| Previewing the current learning area        | One click, no searching                                                     |
| Undoing an operation                        | One click or standard shortcut                                              |
| Resetting the demonstration                 | One clearly discoverable action                                             |
| Duration of the primary demonstration       | Approximately three minutes                                                 |
| Prior domain knowledge required             | Minimal                                                                     |
| Backend required                            | None                                                                        |
| Technical explanation before the first edit | None                                                                        |

---

# Final recommendation

If I could only change **five things** in the existing prototype, I would choose:

1. **Make competencies look like editable paragraphs rather than separate forms.**
2. **Replace the large metadata forms with small, contextual assignment pickers.**
3. **Preserve the selected learning area and competency across document, matrix and preview.**
4. **Hide structural, technical and destructive operations behind contextual menus.**
5. **Make the demonstration instantly available, reliable and resettable.**

The underlying editor can remain just as sophisticated.

The ideal reaction from the person watching the demonstration would be:

> _„Das sieht eigentlich wie ein ganz normales Dokument aus. Aber ich kann dieselben Inhalte auch als Matrix bearbeiten, sie mit anderen Inhalten verknüpfen und ihre Struktur verändern, ohne dass Informationen verloren gehen.“_

That is a much more compelling demonstration of a structured editor than showing how many individual fields, filters and configuration options it supports.
