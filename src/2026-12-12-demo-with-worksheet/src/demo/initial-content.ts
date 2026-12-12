import {
  DragAndDropBlanks,
  FillInTheBlank,
  FreeText,
  ImageDragAndDrop,
  InteractiveVideo,
  MultipleChoice,
  type RootSnapshot,
  SingleChoice,
  TextInput,
  TextContent,
  Worksheet,
} from "../editor/content"
import type { RichTextJSON } from "../editor/rich-text"

export const exerciseTypes = [
  {
    id: "single-choice",
    label: "Single Choice",
    content: [
      SingleChoice.createUnit({
        task: paragraph("Welche Beere heißt auch Bärentraube?"),
        options: [
          { isCorrect: true, text: inline("Bearberries") },
          { isCorrect: false, text: inline("Wolfberries") },
          { isCorrect: false, text: inline("Catberries") },
        ],
      }),
    ],
  },
  {
    id: "multiple-choice",
    label: "Multiple Choice",
    content: [
      MultipleChoice.createUnit({
        task: paragraph("Welche Zahlen sind gerade?"),
        options: [
          { isCorrect: false, text: inline("3") },
          { isCorrect: true, text: inline("4") },
          { isCorrect: true, text: inline("6") },
        ],
      }),
    ],
  },
  {
    id: "text-input",
    label: "Texteingabe",
    content: [
      TextInput.createUnit({
        task: paragraph("Wie heißt die Blaubeere noch?"),
        answers: [inline("Heidelbeere"), inline("Bickbeere")],
      }),
    ],
  },
  {
    id: "fill-in-the-blank",
    label: "Lückentext",
    content: [
      FillInTheBlank.createUnit({
        content: paragraph("Die Hauptstadt von Frankreich ist ", gap("Paris"), "."),
      }),
    ],
  },
  {
    id: "drag-and-drop-blanks",
    label: "Lückentext (Drag & Drop)",
    content: [
      DragAndDropBlanks.createUnit({
        content: paragraph(
          "Im Korb liegen ",
          gap("Trauben"),
          ", ",
          gap("Bananen"),
          " und ein ",
          gap("Apfel"),
          ".",
        ),
        extraAnswers: ["Orange"],
      }),
    ],
  },
  {
    id: "image-drag-and-drop",
    label: "Drag & Drop Bild",
    content: [
      ImageDragAndDrop.createUnit({
        task: paragraph("Wie heißen diese vier Planeten?"),
        image:
          "https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Solar_system.jpg/960px-Solar_system.jpg",
        zonesVisible: true,
        zones: [
          zone("venus", "Planet 1", { x: 23, y: 5, width: 19, height: 19 }, "Venus"),
          zone("erde", "Planet 2", { x: 43, y: 13, width: 19, height: 16 }, "Erde"),
          zone("jupiter", "Planet 3", { x: 60, y: 38, width: 32, height: 24 }, "Jupiter"),
          zone("neptun", "Planet 4", { x: 14, y: 72, width: 23, height: 19 }, "Neptun"),
        ],
        extraAnswers: ["Mond", "Sonne", "Pluto"],
      }),
    ],
  },
  {
    id: "free-text",
    label: "Freitext",
    content: [FreeText.createUnit({ task: paragraph("Wie war dein Tag heute?"), minLength: 50 })],
  },
  {
    id: "worksheet",
    label: "Arbeitsblatt",
    content: [
      Worksheet.createUnit({
        items: [
          {
            position: 0,
            child: TextContent.createUnit({
              content: {
                type: "doc",
                content: [
                  {
                    type: "heading",
                    attrs: { level: 1 },
                    content: [{ type: "text", text: "Unser Sonnensystem" }],
                  },
                  {
                    type: "paragraph",
                    content: [
                      {
                        type: "text",
                        text: "Acht Planeten bewegen sich um die Sonne. Die ersten vier sind Gesteinsplaneten. Jupiter ist der größte Planet unseres Sonnensystems.",
                      },
                    ],
                  },
                ],
              },
            }),
          },
          {
            position: 1,
            child: SingleChoice.createUnit({
              task: paragraph("Welcher Planet ist der größte in unserem Sonnensystem?"),
              options: [
                { isCorrect: false, text: inline("Erde") },
                { isCorrect: true, text: inline("Jupiter") },
                { isCorrect: false, text: inline("Mars") },
              ],
            }),
          },
          {
            position: 2,
            child: MultipleChoice.createUnit({
              task: paragraph("Welche dieser Planeten sind Gesteinsplaneten?"),
              options: [
                { isCorrect: true, text: inline("Merkur") },
                { isCorrect: true, text: inline("Venus") },
                { isCorrect: false, text: inline("Jupiter") },
                { isCorrect: true, text: inline("Mars") },
              ],
            }),
          },
          {
            position: 3,
            child: TextContent.createUnit({
              content: {
                type: "doc",
                content: [
                  {
                    type: "heading",
                    attrs: { level: 2 },
                    content: [{ type: "text", text: "Die Erde und ihr Mond" }],
                  },
                  {
                    type: "paragraph",
                    content: [
                      {
                        type: "text",
                        text: "Die Erde ist der dritte Planet von der Sonne aus gesehen. Ihr Mond ist ein natürlicher Satellit. Für eine Umrundung der Sonne benötigt die Erde ungefähr 365 Tage.",
                      },
                    ],
                  },
                ],
              },
            }),
          },
          {
            position: 4,
            child: FillInTheBlank.createUnit({
              content: paragraph(
                "Die Erde ist der ",
                gap("dritte"),
                " Planet. Ihr natürlicher Satellit heißt ",
                gap("Mond"),
                ".",
              ),
            }),
          },
          {
            position: 5,
            child: TextInput.createUnit({
              task: paragraph(
                "Wie viele Tage benötigt die Erde ungefähr für eine Umrundung der Sonne?",
              ),
              answers: [inline("365"), inline("365 Tage")],
            }),
          },
          {
            position: 6,
            child: FreeText.createUnit({
              task: paragraph(
                "Welchen Planeten würdest du gerne besuchen? Begründe deine Antwort.",
              ),
              minLength: 30,
            }),
          },
        ],
      }),
    ],
  },
  {
    id: "interactive-video",
    label: "Interaktives Video",
    content: [
      InteractiveVideo.createUnit({
        src: "https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Big_Buck_Bunny_4K.webm/Big_Buck_Bunny_4K.webm.480p.vp9.webm",
        marks: [
          {
            title: "Die Hauptfigur",
            startTime: 30,
            autoOpen: true,
            mandatory: false,
            child: SingleChoice.createUnit({
              task: paragraph("Welches Tier ist die Hauptfigur des Films?"),
              options: [
                { isCorrect: true, text: inline("Ein Hase") },
                { isCorrect: false, text: inline("Ein Bär") },
                { isCorrect: false, text: inline("Ein Vogel") },
              ],
            }),
          },
          {
            title: "Der Titel",
            startTime: 75,
            autoOpen: true,
            mandatory: true,
            child: TextInput.createUnit({
              task: paragraph("Wie heißt dieser Film?"),
              answers: [inline("Big Buck Bunny")],
            }),
          },
        ],
      }),
    ],
  },
] as const satisfies readonly { id: string; label: string; content: RootSnapshot }[]

export type ExerciseType = (typeof exerciseTypes)[number]["id"]

function inline(text: string): RichTextJSON {
  return { type: "doc", content: [{ type: "inlineBlock", content: [{ type: "text", text }] }] }
}

function paragraph(...parts: (string | RichTextJSON)[]): RichTextJSON {
  return {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: parts.map((part) =>
          typeof part === "string" ? { type: "text", text: part } : part,
        ),
      },
    ],
  }
}

function gap(text: string): RichTextJSON {
  return { type: "text", text, marks: [{ type: "gap" }] }
}

function zone(
  id: string,
  title: string,
  rect: { x: number; y: number; width: number; height: number },
  answer: string,
) {
  return { id, title, ...rect, answers: [inline(answer)] }
}
