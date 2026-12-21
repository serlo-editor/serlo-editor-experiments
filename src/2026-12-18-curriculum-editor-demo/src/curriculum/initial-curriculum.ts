import type { Competency, Curriculum, LearningArea, Metadata } from "./model.ts"

// Titles, hierarchy and lesson counts follow the outline in SPEC.md. Competency
// wording, associations and sample references are reconstructed demo data.
export const initialCurriculum: Curriculum = {
  id: "gymnasium-mathematik-7",
  subjectId: "mathematics",
  schoolTypeId: "gymnasium",
  grade: 7,
  fundamentalCompetencies: [
    competency(
      "g-terme",
      "Die Schülerinnen und Schüler stellen Terme mit Variablen auf, deuten ihre Struktur und formen sie mithilfe der Rechengesetze um.",
      ["model", "formal"],
      ["numbers", "patterns"],
    ),
    competency(
      "g-symmetrie",
      "Sie erkennen Achsen- und Punktsymmetrie, konstruieren symmetrische Figuren und begründen Zusammenhänge zwischen Winkeln.",
      ["argue", "represent"],
      ["geometry"],
    ),
    competency(
      "g-gleichungen",
      "Sie lösen lineare Gleichungen und nutzen diese zur Modellierung von Sachsituationen, insbesondere in der Prozentrechnung.",
      ["solve", "model"],
      ["numbers", "patterns"],
    ),
    competency(
      "g-daten",
      "Sie beschreiben und vergleichen Daten mithilfe geeigneter Kenngrößen und Darstellungen und beurteilen deren Aussagekraft.",
      ["argue", "represent"],
      ["data"],
    ),
    competency(
      "g-dreiecke",
      "Sie konstruieren und untersuchen Dreiecke und begründen geometrische Zusammenhänge mit den Kongruenzsätzen.",
      ["argue", "solve"],
      ["geometry", "measure"],
    ),
  ],
  learningAreas: [
    area(
      "terme",
      "Terme mit Variablen",
      37,
      [],
      [
        area("terme-aufstellen", "Aufstellen und Interpretieren von Termen", 13, [
          competency(
            "terme-1",
            "stellen zu Sachsituationen Terme mit Variablen auf und erläutern die Bedeutung der Variablen und der einzelnen Termbestandteile.",
            ["model", "communicate"],
            ["patterns"],
          ),
          competency(
            "terme-2",
            "berechnen Termwerte für vorgegebene Belegungen und interpretieren sie im jeweiligen Sachzusammenhang.",
            ["formal", "model"],
            ["numbers", "patterns"],
          ),
          competency(
            "terme-3",
            "beschreiben die Struktur von Termen und wechseln zwischen sprachlichen, algebraischen und geometrischen Darstellungen.",
            ["represent", "communicate"],
            ["patterns"],
          ),
          competency(
            "terme-4",
            "untersuchen Terme auf Gleichwertigkeit und begründen, warum einzelne übereinstimmende Termwerte dafür nicht ausreichen.",
            ["argue"],
            ["patterns"],
          ),
        ]),
        area("terme-umformen", "Umformen von Termen", 24, [
          competency(
            "umformen-1",
            "fassen gleichartige Glieder zusammen und nutzen Rechengesetze, um Terme zu vereinfachen.",
            ["formal"],
            ["numbers", "patterns"],
          ),
          competency(
            "umformen-2",
            "multiplizieren Summen aus und klammern gemeinsame Faktoren aus. Sie begründen ihre Umformungen mit dem Distributivgesetz.",
            ["formal", "argue"],
            ["patterns"],
          ),
          competency(
            "umformen-3",
            "wenden die binomischen Formeln in beiden Richtungen an und veranschaulichen sie auch geometrisch.",
            ["formal", "represent"],
            ["patterns", "geometry"],
          ),
          competency(
            "umformen-4",
            "wählen zur Lösung eines Problems eine zweckmäßige Form eines Terms und prüfen Umformungen auf mögliche Fehler.",
            ["solve", "argue"],
            ["patterns"],
          ),
        ]),
      ],
    ),
    area(
      "symmetrie",
      "Geometrische Figuren: Symmetrie und Winkel",
      21,
      [],
      [
        area(
          "achsen-punktsymmetrie",
          "Achsen- und punktsymmetrische Figuren",
          12,
          [
            competency(
              "symmetrie-1",
              "erkennen und beschreiben Achsen- und Punktsymmetrie bei Figuren und Mustern und bestimmen Symmetrieachsen oder Symmetriezentren.",
              ["communicate", "represent"],
              ["geometry"],
            ),
            competency(
              "symmetrie-2",
              "konstruieren Spiegelbilder an einer Geraden oder einem Punkt und nutzen die Eigenschaften der jeweiligen Abbildung zur Begründung.",
              ["formal", "argue"],
              ["geometry"],
            ),
            competency(
              "symmetrie-3",
              "untersuchen besondere Vierecke auf Symmetrien und leiten daraus Eigenschaften ihrer Seiten, Winkel und Diagonalen ab.",
              ["argue", "solve"],
              ["geometry"],
            ),
          ],
          [],
          {
            crossReferenceIds: ["art7-symmetry"],
            educationalGoalIds: ["culture"],
            resourceIds: ["symmetry"],
          },
        ),
        area("winkel", "Winkelbetrachtungen an Figuren", 9, [
          competency(
            "winkel-1",
            "nutzen die Beziehungen von Neben-, Scheitel-, Stufen- und Wechselwinkeln, um Winkelgrößen zu bestimmen und ihre Ergebnisse zu begründen.",
            ["argue", "solve"],
            ["geometry", "measure"],
          ),
          competency(
            "winkel-2",
            "begründen die Innenwinkelsumme im Dreieck und verwenden sie bei Berechnungen in geometrischen Figuren.",
            ["argue", "formal"],
            ["geometry", "measure"],
          ),
          competency(
            "winkel-3",
            "zerlegen Vielecke in Dreiecke und bestimmen so die Innenwinkelsumme weiterer Figuren.",
            ["solve", "represent"],
            ["geometry", "measure"],
          ),
        ]),
      ],
    ),
    area(
      "gleichungen",
      "Lineare Gleichungen und Vertiefung der Prozentrechnung",
      17,
      [
        competency(
          "gleichungen-1",
          "lösen lineare Gleichungen mit einer Variablen durch Äquivalenzumformungen und überprüfen ihre Lösungen.",
          ["formal", "argue"],
          ["numbers", "patterns"],
        ),
        competency(
          "gleichungen-2",
          "übersetzen Sachprobleme in lineare Gleichungen und beurteilen ihre Lösungen im ursprünglichen Kontext.",
          ["model", "solve"],
          ["patterns"],
        ),
        competency(
          "gleichungen-3",
          "berechnen Grundwert, Prozentwert und Prozentsatz in komplexeren Sachsituationen und erklären ihre Rechenwege.",
          ["model", "communicate"],
          ["numbers"],
        ),
        competency(
          "gleichungen-4",
          "untersuchen aufeinanderfolgende prozentuale Änderungen und unterscheiden Prozentangaben von Änderungen in Prozentpunkten.",
          ["argue", "model"],
          ["numbers"],
          { educationalGoalIds: ["consumers"], resourceIds: ["discount"] },
        ),
      ],
      [],
      {
        educationalGoalIds: ["life", "consumers"],
        crossReferenceIds: ["m6-percent", "m8-functions"],
      },
    ),
    area(
      "daten",
      "Kenngrößen von Daten",
      8,
      [
        competency(
          "daten-1",
          "bestimmen Minimum, Maximum, Median und Quartile einer Datenreihe und interpretieren die Kenngrößen im Sachzusammenhang.",
          ["formal", "model"],
          ["data"],
        ),
        competency(
          "daten-2",
          "stellen Daten mit Boxplots dar, lesen daraus Kenngrößen ab und vergleichen Verteilungen anhand ihrer Lage und Streuung.",
          ["represent", "argue"],
          ["data"],
          { resourceIds: ["boxplot"] },
        ),
        competency(
          "daten-3",
          "wählen geeignete Kenngrößen zum Vergleich von Datensätzen und erläutern, wie sich auffällige Werte auf das arithmetische Mittel und den Median auswirken.",
          ["argue", "communicate"],
          ["data"],
          { crossReferenceIds: ["geo7-data"] },
        ),
      ],
      [],
      {
        educationalGoalIds: ["digital"],
        crossReferenceIds: ["geo7-data", "it7-data"],
        resourceIds: ["boxplot"],
      },
    ),
    area("kongruenz", "Kongruenz, besondere Dreiecke und Dreieckskonstruktionen", 29, [
      competency(
        "dreiecke-1",
        "beschreiben kongruente Figuren und begründen die Kongruenz von Dreiecken mithilfe geeigneter Kongruenzsätze.",
        ["argue", "communicate"],
        ["geometry"],
      ),
      competency(
        "dreiecke-2",
        "untersuchen gleichschenklige, gleichseitige und rechtwinklige Dreiecke und begründen deren Eigenschaften.",
        ["argue", "solve"],
        ["geometry"],
      ),
      competency(
        "dreiecke-3",
        "konstruieren Dreiecke aus gegebenen Seitenlängen und Winkelgrößen und dokumentieren die Konstruktionsschritte.",
        ["formal", "communicate"],
        ["geometry", "measure"],
      ),
      competency(
        "dreiecke-4",
        "entscheiden, ob gegebene Bestimmungsstücke ein Dreieck eindeutig festlegen, und erklären ihre Entscheidung anhand von Konstruktionen.",
        ["argue", "represent"],
        ["geometry"],
      ),
      competency(
        "dreiecke-5",
        "nutzen den Satz des Thales und geometrische Ortslinien bei Konstruktionen und begründen die Lösbarkeit der Aufgaben.",
        ["solve", "argue"],
        ["geometry"],
      ),
    ]),
  ],
}

function area(
  id: string,
  title: string,
  estimatedLessons: number,
  competencies: Competency[],
  learningAreas: LearningArea[] = [],
  metadata: Partial<Metadata> = {},
): LearningArea {
  return { id, title, estimatedLessons, learningAreas, competencies, ...withMetadata(metadata) }
}

function competency(
  id: string,
  text: string,
  processCompetencyIds: string[],
  contentDomainIds: string[],
  metadata: Partial<Metadata> = {},
): Competency {
  return {
    id,
    description: {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text }] }],
    },
    processCompetencyIds,
    contentDomainIds,
    ...withMetadata(metadata),
  }
}

function withMetadata(metadata: Partial<Metadata>): Metadata {
  return { educationalGoalIds: [], crossReferenceIds: [], resourceIds: [], ...metadata }
}
