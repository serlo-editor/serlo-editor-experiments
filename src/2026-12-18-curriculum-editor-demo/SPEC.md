# Demo: Editor für einen Lehrplan

## 1. Zielsetzung

Erstelle einen interaktiven Demo-Editor zur Erstellung und Bearbeitung eines Fachlehrplans. Als Referenz dient der bayerische LehrplanPLUS für Mathematik am Gymnasium in Jahrgangsstufe 7.

https://www.lehrplanplus.bayern.de/fachlehrplan/gymnasium/7/mathematik

Die Demo soll insbesondere zeigen, wie strukturierte Dokumente mit komplexen Metadaten, kontrollierten Vokabularen, rekursiven Strukturen und Referenzen auf externe Entitäten bearbeitet werden können.

Es geht nicht um die Implementierung eines vollständigen Lehrplanmanagementsystems.

## 2. Domänenmodell

Definiere folgende Datenstrukturen in TypeScript. `RichText` soll das bestehende Richtext-Modell verwenden.

```typescript
type ID = string

interface Curriculum {
  id: ID
  subjectId: ID
  schoolTypeId: ID
  grade: number

  fundamentalCompetencies: Competency[]
  learningAreas: LearningArea[]
}

interface Metadata {
  educationalGoalIds: ID[]
  crossReferenceIds: ID[]
  resourceIds: ID[]
}

interface LearningArea extends Metadata {
  id: ID
  title: string
  estimatedLessons?: number

  learningAreas: LearningArea[]
  competencies: Competency[]
}

interface Competency extends Metadata {
  id: ID
  description: RichText

  processCompetencyIds: ID[]
  contentDomainIds: ID[]
}
```

### Anforderungen an das Datenmodell

- Lernbereiche können rekursiv verschachtelt werden.
- Alle Lernbereiche und Kompetenzen besitzen stabile IDs.
- Gliederungsnummern werden aus der Dokumentstruktur abgeleitet.
- Metadaten referenzieren externe Entitäten über IDs.
- Reihenfolge der Elemente ergibt sich aus ihrer Position im jeweiligen Array.
- Grundlegende Kompetenzen und Kompetenzerwartungen verwenden dieselbe Grundstruktur, werden aber in unterschiedlichen Dokumentbereichen dargestellt.
- Inhalte und Metadaten sind unabhängig voneinander bearbeitbar.
- Der gesamte Lehrplan lässt sich als JSON serialisieren.

## 3. Kontrollierte Vokabulare

Definiere die folgenden Vokabulare als separate Datenbestände. Die Auswahlkomponenten dürfen keine fachspezifischen Auswahlwerte fest implementieren.

### 3.1 Prozessbezogene Kompetenzen

- Argumentieren
- Probleme lösen
- Modellieren
- Darstellungen verwenden
- Mit symbolischen, formalen und technischen Elementen der Mathematik umgehen
- Kommunizieren

### 3.2 Gegenstandsbereiche

- Zahlen und Operationen
- Größen und Messen
- Raum und Form
- Muster und Strukturen/Funktionaler Zusammenhang
- Daten und Zufall

### 3.3 Übergreifende Bildungs- und Erziehungsziele

- Alltagskompetenz und Lebensökonomie
- Berufliche Orientierung
- Bildung für Nachhaltige Entwicklung (Umweltbildung, Globales Lernen)
- Familien- und Sexualerziehung
- Gesundheitsförderung
- Interkulturelle Bildung
- Kulturelle Bildung
- Medienbildung/Digitale Bildung
- Ökonomische Verbraucherbildung
- Politische Bildung
- Soziales Lernen
- Sprachliche Bildung
- Technische Bildung
- Verkehrserziehung
- Werteerziehung

### 3.4 Servicematerialien

Materialtypen:

- Illustrierende Aufgabe
- Ergänzendes Material
- Erläuterung
- ByCS-Material

Kennzeichnungen:

- Neu
- Digital
- Inklusion
- Alltagskompetenzen
- Verfassungsviertelstunde

### 3.5 Allgemeine Vokabulare

Definiere zusätzlich Auswahlwerte für:

- Schularten
- Unterrichtsfächer
- Jahrgangsstufen

Diese werden insbesondere zur Filterung und Suche nach Querverweisen benötigt.

### 3.6 Struktur der Vokabulare

```typescript
interface Vocabulary {
  id: ID
  label: string
  entries: VocabularyEntry[]
}

interface VocabularyEntry {
  id: ID
  label: string
  description?: string
}
```

Alle Vokabulare werden unabhängig vom eigentlichen Lehrplandokument bereitgestellt.

## 4. Referenzdaten

Definiere einen separaten Datenbestand für externe Entitäten.

### Lehrplanverweise

```typescript
interface CurriculumReference {
  id: ID
  title: string
  code: string

  subjectId: ID
  schoolTypeId: ID
  grade: number

  url?: string
}
```

### Servicematerialien

```typescript
interface Resource {
  id: ID
  title: string
  description?: string

  typeId: ID
  flagIds: ID[]

  attachments: Attachment[]
}

interface Attachment {
  title: string
  url: string
  type: "file" | "link"
}
```

Für die Demo genügt ein lokal definierter Datenbestand. Eine Backend-Anbindung ist nicht notwendig.

## 5. Initialer Lehrplan

Verwende den tatsächlichen Fachlehrplan Mathematik 7 als Grundlage für die initialen Demo-Daten.

| Gliederung | Lernbereich                                              | Unterrichtsstunden |
| ---------- | -------------------------------------------------------- | -----------------: |
| M7 1       | Terme mit Variablen                                      |                 37 |
| M7 1.1     | Aufstellen und Interpretieren von Termen                 |                 13 |
| M7 1.2     | Umformen von Termen                                      |                 24 |
| M7 2       | Geometrische Figuren: Symmetrie und Winkel               |                 21 |
| M7 2.1     | Achsen- und punktsymmetrische Figuren                    |                 12 |
| M7 2.2     | Winkelbetrachtungen an Figuren                           |                  9 |
| M7 3       | Lineare Gleichungen und Vertiefung der Prozentrechnung   |                 17 |
| M7 4       | Kenngrößen von Daten                                     |                  8 |
| M7 5       | Kongruenz, besondere Dreiecke und Dreieckskonstruktionen |                 29 |

Übernimm insbesondere:

- Grundlegende Kompetenzen
- Sämtliche Lernbereiche und Unterlernbereiche
- Kompetenzerwartungen
- Zeitrichtwerte
- Zuordnungen zu prozessbezogenen Kompetenzen
- Zuordnungen zu Gegenstandsbereichen
- Übergreifende Bildungs- und Erziehungsziele
- Ausgewählte Querverweise

Verwende möglichst authentische Daten. Kennzeichne nicht verfügbare oder künstlich ergänzte Daten ausdrücklich als Mock-Daten.

## 6. Aufbau des Editors

Verwende einen strukturierten, dokumentorientierten Editor. Die Bearbeitung soll sich wie die Arbeit an einem Dokument anfühlen, nicht wie die Bearbeitung einer Datenbankmaske.

### Layout

```text
┌──────────────────────────────────────────────────────────┐
│ Mathematik 7 · Gymnasium                                 │
│                         Rückgängig  Vorschau  JSON       │
├──────────────────┬───────────────────────────────────────┤
│                  │                                       │
│ Gliederung       │ M7 4 Kenngrößen von Daten             │
│                  │                                       │
│ Grundlegende     │ Unterrichtsstunden: [8]               │
│ Kompetenzen      │                                       │
│                  │ Kompetenzerwartungen                  │
│ Fachlehrplan     │                                       │
│                  │ Die Schülerinnen und Schüler ...      │
│ ▾ 1 Terme        │                                       │
│   1.1 Aufstellen │ ⠿ • Kompetenzbeschreibung             │
│   1.2 Umformen   │                                       │
│                  │     [Argumentieren] [Modellieren]     │
│ ▸ 2 Symmetrie    │     [Daten und Zufall]                │
│                  │     + Metadaten                       │
│ 3 Gleichungen    │                                       │
│ 4 Kenngrößen  ●  │ ⠿ • Weitere Kompetenzbeschreibung    │
│ 5 Kongruenz      │                                       │
│                  │     [Darstellungen verwenden]        │
│ + Lernbereich    │     + Metadaten                       │
│                  │                                       │
│                  │ + Kompetenzerwartung                  │
│                  │ + Unterlernbereich                    │
│                  │                                       │
│                  │ ▸ Querverweise                        │
│                  │ ▸ Übergreifende Bildungsziele         │
│                  │ ▸ Servicematerialien                  │
└──────────────────┴───────────────────────────────────────┘
```

### 6.1 Gliederung

Die linke Seitenleiste zeigt die hierarchische Dokumentstruktur.

Funktionen:

- Navigation zu Lernbereichen
- Auf- und Zuklappen von Unterlernbereichen
- Hinzufügen von Lernbereichen
- Umbenennen
- Löschen
- Verschieben
- Ändern der Verschachtelung
- Automatische Aktualisierung der Gliederungsnummern
- Hervorhebung des ausgewählten Lernbereichs

### 6.2 Lernbereichseditor

Ein Lernbereich besitzt folgende bearbeitbare Eigenschaften:

| Eigenschaft          | UI-Komponente                                 |
| -------------------- | --------------------------------------------- |
| Titel                | Textfeld oder inline bearbeitbare Überschrift |
| Unterrichtsstunden   | Numerisches Eingabefeld                       |
| Kompetenzerwartungen | Sortierbare Liste                             |
| Unterlernbereiche    | Verschachtelte Liste                          |
| Querverweise         | Reference Picker                              |
| Bildungsziele        | Vocabulary Picker                             |
| Servicematerialien   | Resource Picker                               |

Metadaten sollen bei Bedarf ein- und ausgeklappt werden können.

### 6.3 Kompetenzeditor

Jede Kompetenz besteht aus:

- Bearbeitbarer Richtext-Beschreibung
- Prozessbezogenen Kompetenzen
- Gegenstandsbereichen
- Übergreifenden Bildungszielen
- Querverweisen
- Servicematerialien

Zeige zugeordnete Metadaten als kompakte Chips unterhalb der Kompetenzbeschreibung an.

Bearbeitungsfunktionen:

- Richtext bearbeiten
- Kompetenz hinzufügen
- Kompetenz löschen
- Kompetenz duplizieren
- Kompetenz verschieben
- Metadaten hinzufügen und entfernen

Metadaten sollen nicht den eigentlichen Kompetenztext dominieren.

## 7. Generische Auswahlkomponenten

### 7.1 Vocabulary Picker

Implementiere eine wiederverwendbare Komponente zur Auswahl von Einträgen aus kontrollierten Vokabularen.

```typescript
interface VocabularyPickerProps {
  vocabulary: Vocabulary
  value: ID[]
  onChange: (value: ID[]) => void

  multiple: boolean
  searchable?: boolean
}
```

Unterstützte Funktionen:

- Einfach- und Mehrfachauswahl
- Checkboxen bei Mehrfachauswahl
- Suche innerhalb des Vokabulars
- Anzeige bereits ausgewählter Einträge
- Entfernen einzelner Einträge
- Optional gruppierte Darstellung mehrerer Vokabulare

Beispiel:

```text
┌───────────────────────────────────┐
│ Kompetenzbereiche zuordnen        │
│                                   │
│ Prozessbezogene Kompetenzen       │
│ ☑ Argumentieren                   │
│ ☐ Probleme lösen                  │
│ ☑ Modellieren                     │
│ ☐ Darstellungen verwenden         │
│ ☐ Kommunizieren                   │
│                                   │
│ Gegenstandsbereiche               │
│ ☐ Zahlen und Operationen          │
│ ☐ Größen und Messen               │
│ ☐ Raum und Form                   │
│ ☐ Funktionaler Zusammenhang       │
│ ☑ Daten und Zufall                │
│                                   │
│                          Fertig   │
└───────────────────────────────────┘
```

### 7.2 Reference Picker

Implementiere eine generische Komponente zur Auswahl externer Entitäten.

```typescript
interface ReferencePickerProps<T> {
  value: ID[]

  search: (query: string, filters: Record<string, unknown>) => Promise<T[]>

  resolve: (ids: ID[]) => Promise<T[]>

  onChange: (value: ID[]) => void
}
```

Für Lehrplanverweise unterstützt die Komponente folgende Filter:

- Schulart
- Jahrgangsstufe
- Unterrichtsfach
- Volltextsuche

Suchergebnisse zeigen Titel und fachlichen Kontext. Im Dokument wird ausschließlich die Referenz gespeichert, nicht die vollständige externe Entität.

### 7.3 Resource Picker

Verwende denselben grundlegenden Auswahlmechanismus für Servicematerialien.

Zusätzliche Filter:

- Materialtyp
- Kennzeichnungen

Ressourcen werden ebenfalls ausschließlich referenziert.

## 8. Weitere Ansichten

### 8.1 Kompetenzmatrix

Ermögliche die tabellarische Bearbeitung der Kompetenzzuordnungen.

```text
                        Argumentieren   Modellieren   ...
Terme aufstellen              ☐              ☑
Binomische Formeln            ☑              ☐
Boxplots erstellen            ☐              ☐
```

Zeilen repräsentieren Kompetenzerwartungen, Spalten repräsentieren Kategorien eines ausgewählten Vokabulars.

Änderungen in der Matrix müssen unmittelbar in der Dokumentansicht sichtbar werden und umgekehrt.

### 8.2 Vorschau

Zeige den Lehrplan in einer nicht bearbeitbaren, an LehrplanPLUS angelehnten Darstellung.

- Hierarchische Überschriften
- Zeitrichtwerte
- Kompetenzerwartungen als Aufzählungen
- Aufklappbare Metadaten
- Querverweise und Servicematerialien
- Keine Bearbeitungselemente

### 8.3 JSON-Ansicht

Ermögliche die Anzeige und den Export des aktuellen Lehrplans als JSON. Diese Ansicht dient insbesondere zur Überprüfung des Datenmodells.

## 9. Validierung und Verhalten

- IDs müssen eindeutig und stabil sein.
- Referenzen müssen auflösbar sein. Fehlende Ziele werden sichtbar gekennzeichnet.
- Lernbereiche dürfen keine zyklische Verschachtelung besitzen.
- Unterrichtsstunden dürfen nicht negativ sein.
- Doppelte Zuordnungen innerhalb eines Vokabulars sind nicht zulässig.
- Abweichungen zwischen Zeitrichtwerten eines Lernbereichs und der Summe seiner Unterlernbereiche werden als Hinweis angezeigt.
- Änderungen an der Dokumentstruktur aktualisieren abgeleitete Gliederungsnummern.
- Änderungen sollen rückgängig gemacht werden können.
- Alle Ansichten greifen auf denselben Dokumentzustand zu.

## 10. Designanforderungen

Orientiere dich an `DESIGN.md`.

- Content first
- Minimalistische, übersichtliche Darstellung
- Blau-violette Primärfarbe
- Lucide-Icons
- Sichtbare Aktionen für häufige Bearbeitungsschritte
- Keine ausschließlich über Hover erreichbaren Funktionen
- Progressive Offenlegung komplexer Metadaten
- Konsistente Auswahlkomponenten
- Tastaturbedienbarkeit
- Zugängliche Alternativen zu Drag-and-drop

## 11. Technischer Schwerpunkt der Demo

Die Demo soll insbesondere folgende generische Editor-Capabilities demonstrieren:

| Capability                  | Anwendung                              |
| --------------------------- | -------------------------------------- |
| Named Child Slots           | Kompetenzen und Unterlernbereiche      |
| Recursive Nodes             | Lernbereichshierarchie                 |
| Richtext Slots              | Kompetenzbeschreibungen                |
| Primitive Attributes        | Titel und Zeitrichtwerte               |
| Vocabulary References       | Kompetenzbereiche und Bildungsziele    |
| External Entity References  | Querverweise und Ressourcen            |
| Computed Properties         | Gliederungsnummern und Stundensummen   |
| Contextual Metadata Editing | Metadaten einzelner Kompetenzen        |
| Alternative Document Views  | Dokumentansicht, Matrix, Vorschau      |
| Schema Validation           | Strukturelle und fachliche Invarianten |

Implementiere diese Konzepte möglichst unabhängig von der konkreten Lehrplandomäne. Vermeide gleichzeitig vorzeitige Abstraktionen, die nicht durch die Demo benötigt werden.

## 12. Abgrenzung

Nicht Bestandteil der Demo:

- Benutzerverwaltung
- Berechtigungssystem
- Backend und Datenbank
- Kollaborative Bearbeitung
- Lehrplanversionierung
- Freigabe- und Veröffentlichungsworkflows
- Vollständige Lehrpläne anderer Fächer und Jahrgangsstufen
- Länderübergreifender Lehrplanvergleich
- RDF-/SKOS-Export

Die Demo soll lokal und mit vorbereiteten Daten vollständig funktionieren.

## 13. Akzeptanzkriterien

Die Demo gilt als vollständig, wenn:

- Ein realistischer Fachlehrplan beim Start geladen wird.
- Lernbereiche hinzugefügt, gelöscht, verschoben und verschachtelt werden können.
- Kompetenzerwartungen im Richtexteditor bearbeitet werden können.
- Sämtliche vorgesehenen Metadatentypen bearbeitbar sind.
- Kontrollierte Vokabulare separat definiert sind.
- Externe Entitäten gesucht und referenziert werden können.
- Änderungen zwischen Dokumentansicht und Kompetenzmatrix synchron sind.
- Eine nicht bearbeitbare Vorschau existiert.
- Der aktuelle Dokumentzustand als JSON ausgegeben werden kann.
- Keine Backend-Anbindung zum Ausprobieren der Demo erforderlich ist.
