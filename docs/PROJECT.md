# Serlo Editor — Project Definition

This document defines the product vision, scope, priorities, and strategic boundaries for developers and AI coding agents. It describes the intended product, not the current implementation or a release roadmap.

## 1. Mission and vision

Enable educators to create outstanding digital learning experiences with minimal technical effort, and enable learners to engage with these materials independently and with intrinsic motivation.

Within five to ten years, the Serlo Editor aims to be a leading open-source authoring tool for educational content. It should be freely available and widely adopted within existing educational platforms, particularly in German-speaking countries (DACH).

We believe in a multi-editor ecosystem: educational platforms should be able to offer different authoring tools for different needs. The Serlo Editor does not aim to become a universal editor, a mandatory industry standard, or a general-purpose technical infrastructure.

## 2. Target groups

- **Primary authors:** teachers, particularly those with limited technical proficiency or confidence.
- **Additional authors:** university lecturers, vocational trainers, and other educators.
- **Primary beneficiaries:** learners across subjects and educational levels.
- **Integration partners:** primarily school learning platforms; potentially higher-education platforms, OER repositories, and educational publishers.

The product is subject-agnostic. Mathematical notation and subject-specific educational elements are supported without making mathematics the organizing principle of the editor.

## 3. Product principles

1. **Ease of authoring and quality of learning come first.** Both take precedence over extensibility, feature breadth, technical elegance, and integration breadth. Neither should routinely be sacrificed for the other.
2. **Familiar authoring experience.** Aim for the accessibility and interaction quality of familiar WYSIWYG editors and leading commercial authoring tools, combined with educational semantics and interactive content. Strict visual equivalence between authoring and learning views is not required where a structured editing interface is easier to use.
3. **Learner-centered design.** Support meaningful activity, independent learning, motivating feedback, and materials that can foster intrinsic motivation. Avoid equating engagement with points, rewards, or time spent.
4. **Support, do not prescribe.** Help educators create good learning materials through discoverable tools and optional assistance while preserving their didactic autonomy. Adaptive assistance remains a possible extension.
5. **Open source and freely available.** The product should provide a credible free alternative to commercial authoring tools. Openness is a product commitment, not a requirement to build an extension marketplace.
6. **Content first.** Follow [DESIGN.md](./DESIGN.md) for visual and interaction principles, including discoverability, consistency, and accessibility.

## 4. Product scope

The Serlo Editor is an embeddable frontend component for creating, presenting, interacting with, and reviewing educational content. Authoring is one part of the learning-content lifecycle, not the entire product.

### Learning documents

Support content that can be represented as a single interactive web document:

- Individual interactive exercises.
- Worksheets and explanatory learning materials.
- Complete digital learning paths contained within one document, including sequences of learning activities.

Support combinations of rich text, multimedia, interactive exercises, hints, solutions, and feedback. The initial prototype focuses on text, multiple-choice, fill-in-the-gap, and free-form exercises; this is not the final product catalog.

The boundary is document-level learning. Organizing multiple independent documents into courses, lessons, or larger institutional structures belongs to the host application.

### Learning lifecycle

The product should support:

- Authoring and editing educational content.
- Previewing learner and feedback experiences without persisting preview interactions as actual learner data.
- Read-only presentation and interactive learning.
- Capturing learner responses and making them available to the host for submission and persistence.
- Generating or presenting pedagogical feedback and supporting review of submitted responses.
- Presenting collected results for a particular learning document to educators, including responses from multiple learners.

Primary use cases are homework and independent learning. Use during classroom instruction is also relevant. Formal assessment, formative learning-status tests, grading, examinations, and group-work workflows are not target use cases. Pedagogical feedback during learning remains in scope.

## 5. Embedding and responsibilities

Integrate directly into existing educational applications rather than building a competing LMS. The frontend component should support host-controlled integration and presentation.

| Serlo Editor                                               | Host application                                    |
| ---------------------------------------------------------- | --------------------------------------------------- |
| Educational document authoring and rendering               | User accounts, identity, permissions                |
| Document-level learner interaction and feedback            | Persistent storage and submission management        |
| Document-level presentation of collected learner responses | Course and multi-document organization              |
| Interfaces for content, answers, and feedback              | Learner progress across documents and courses       |
| UI for reviewing results associated with a document        | Platform-wide analytics and institutional workflows |

A minimal standalone application may be provided for development, demonstration, testing, and evaluation. It is not intended to become a full-featured hosted authoring service or the primary distribution channel.

## 6. Technical direction

- Model learning content semantically, not merely as rich text and homogeneous block lists. Support named child slots, constrained structures, and domain-specific invariants where educational content requires them.
- Support loading and saving structured documents as JSON. Keep learning content, learner responses, and feedback distinguishable in the data model.
- Support relevant authoring, presentation, learning, and evaluation contexts. Preview should reuse actual learner-facing behavior with isolated interaction state.
- Expose integration interfaces for AI-assisted workflows. AI should provide seamless, optional assistance rather than dictate pedagogical decisions. Specific AI providers, features, and processing boundaries are not yet fixed.
- Design for convertibility to and from other content formats where useful. Do not assume the internal format should become a universal interchange standard. Specific formats and converter guarantees remain open.
- Initially develop and maintain a curated set of first-party content types. Preserve reasonable opportunities for future extension, but do not build a public plugin ecosystem or general-purpose framework ahead of demonstrated need.

## 7. Quality requirements

- **Accessibility:** target WCAG 2.2 AA, as specified in DESIGN.md.
- **Privacy:** meet the needs of educational host applications; avoid unnecessary processing of learner data.
- **Internationalization:** support multiple languages and localization.
- **Responsive use:** prioritize a good mobile learning experience while supporting accessible authoring interfaces.
- **Offline use:** desirable, but lower priority than core authoring, learning, and integration capabilities. No comprehensive offline guarantee is currently defined.

## 8. Success criteria

- Educators without technical confidence can create meaningful learning materials easily, including on first use.
- Learners and educators provide consistently positive feedback on the learning and authoring experience.
- The editor becomes an available authoring option in most relevant learning systems in the DACH region.
- Adoption by educators and reach among learners grow substantially.

These are directional criteria, not measured baselines or fixed numerical targets. Evaluate usability and learner experience directly; distribution alone is insufficient evidence of product quality.

## 9. Project boundaries and open decisions

The current project is a privately driven open-source initiative. Limited external funding is possible; no specific funding or governance model is established here.

Do not treat the following as committed roadmap items:

- A public third-party content-type API, extension registry, or marketplace.
- A universal document format or specific import/export standards.
- A comprehensive offline synchronization architecture.
- A particular AI provider, AI feedback architecture, or adaptive learning system.

Still to clarify: the role of OER as a mission beyond open-source software; the exact boundaries of document-level result aggregation and feedback generation; supported interchange formats; and measurable usability and adoption targets.

## 10. References

- [Product website](https://en.serlo.org/editor) — previous public product positioning, content types, and integration ambitions; not a binding roadmap for the new implementation.
- [Legacy implementation](https://github.com/serlo/frontend/tree/staging/packages/editor) — deprecated implementation, integration experience, and existing product behavior.
- [Current prototype](https://github.com/serlo-editor/serlo-editor-experiments/tree/main/src/current) — current experimental implementation and API direction.
- [2026-08-31-editor-prototype-goals.md](./2026-08-31-editor-prototype-goals.md) — initial prototype scope and technical motivation (historical).
- [DESIGN.md](./DESIGN.md) — visual language, usability, accessibility, and interaction requirements.

Use this document to resolve product-scope decisions. Use DESIGN.md for UI decisions and the relevant implementation documentation for technical details. Historical references do not override the strategic direction defined here.
