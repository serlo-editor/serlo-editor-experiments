import type { CurriculumReference, Resource, Vocabulary } from "./model.ts"

export const sourceUrl = "https://www.lehrplanplus.bayern.de/fachlehrplan/gymnasium/7/mathematik"

export const processCompetencies = vocabulary("process", "Prozessbezogene Kompetenzen", {
  argue: "Argumentieren",
  solve: "Probleme lösen",
  model: "Modellieren",
  represent: "Darstellungen verwenden",
  formal: "Mit symbolischen, formalen und technischen Elementen der Mathematik umgehen",
  communicate: "Kommunizieren",
})

export const contentDomains = vocabulary("domain", "Gegenstandsbereiche", {
  numbers: "Zahlen und Operationen",
  measure: "Größen und Messen",
  geometry: "Raum und Form",
  patterns: "Muster und Strukturen/Funktionaler Zusammenhang",
  data: "Daten und Zufall",
})

export const educationalGoals = vocabulary("goals", "Übergreifende Bildungs- und Erziehungsziele", {
  life: "Alltagskompetenz und Lebensökonomie",
  careers: "Berufliche Orientierung",
  sustainability: "Bildung für Nachhaltige Entwicklung (Umweltbildung, Globales Lernen)",
  family: "Familien- und Sexualerziehung",
  health: "Gesundheitsförderung",
  intercultural: "Interkulturelle Bildung",
  culture: "Kulturelle Bildung",
  digital: "Medienbildung/Digitale Bildung",
  consumers: "Ökonomische Verbraucherbildung",
  politics: "Politische Bildung",
  social: "Soziales Lernen",
  language: "Sprachliche Bildung",
  technology: "Technische Bildung",
  traffic: "Verkehrserziehung",
  values: "Werteerziehung",
})

export const materialTypes = vocabulary("typeId", "Materialtyp", {
  task: "Illustrierende Aufgabe",
  supplement: "Ergänzendes Material",
  explanation: "Erläuterung",
  bycs: "ByCS-Material",
})

export const materialFlags = vocabulary("flagId", "Kennzeichnung", {
  new: "Neu",
  digital: "Digital",
  inclusion: "Inklusion",
  life: "Alltagskompetenzen",
  constitution: "Verfassungsviertelstunde",
})

export const schoolTypes = vocabulary("schoolTypeId", "Schulart", {
  gymnasium: "Gymnasium",
  realschule: "Realschule",
  mittelschule: "Mittelschule",
  grundschule: "Grundschule",
  fos: "Fachoberschule",
  bos: "Berufsoberschule",
})

export const subjects = vocabulary("subjectId", "Unterrichtsfach", {
  mathematics: "Mathematik",
  physics: "Physik",
  informatics: "Informatik",
  geography: "Geographie",
  art: "Kunst",
  german: "Deutsch",
  economics: "Wirtschaft und Recht",
})

export const grades = vocabulary(
  "grade",
  "Jahrgangsstufe",
  Object.fromEntries(Array.from({ length: 13 }, (_, index) => [index + 1, String(index + 1)])),
)

// Demo references, not official LehrplanPLUS cross-reference assignments.
export const references: CurriculumReference[] = [
  {
    id: "m6-percent",
    title: "Prozentrechnung",
    code: "M6",
    subjectId: "mathematics",
    schoolTypeId: "gymnasium",
    grade: 6,
  },
  {
    id: "m8-functions",
    title: "Funktionale Zusammenhänge",
    code: "M8",
    subjectId: "mathematics",
    schoolTypeId: "gymnasium",
    grade: 8,
  },
  {
    id: "geo7-data",
    title: "Karten und Klimadiagramme auswerten",
    code: "Geo7",
    subjectId: "geography",
    schoolTypeId: "gymnasium",
    grade: 7,
  },
  {
    id: "art7-symmetry",
    title: "Symmetrie als Gestaltungsmittel",
    code: "Ku7",
    subjectId: "art",
    schoolTypeId: "gymnasium",
    grade: 7,
  },
  {
    id: "it7-data",
    title: "Daten strukturieren und auswerten",
    code: "Inf7",
    subjectId: "informatics",
    schoolTypeId: "realschule",
    grade: 7,
  },
]

export const resources: Resource[] = [
  {
    id: "boxplot",
    title: "Zwei Messreihen vergleichen",
    description: "Mock: Arbeitsauftrag zu Median, Quartilen und Boxplots.",
    typeId: "task",
    flagIds: ["digital", "new"],
    attachments: [],
  },
  {
    id: "discount",
    title: "Rabatte im Alltag",
    description: "Mock: Ein Einkaufsbeispiel zur vertieften Prozentrechnung.",
    typeId: "supplement",
    flagIds: ["life", "inclusion"],
    attachments: [],
  },
  {
    id: "symmetry",
    title: "Symmetrie entdecken",
    description: "Mock: Materialeintrag mit einem Link zur offiziellen Ausgangsseite.",
    typeId: "explanation",
    flagIds: ["digital"],
    attachments: [{ title: "Fachlehrplan auf LehrplanPLUS", url: sourceUrl, type: "link" }],
  },
]

function vocabulary(id: string, label: string, entries: Record<string, string>): Vocabulary {
  return { id, label, entries: Object.entries(entries).map(([id, label]) => ({ id, label })) }
}
