import type { RichTextJSON } from "@editor/rich-text"

export type ID = string
export type RichText = RichTextJSON

export interface Curriculum {
  id: ID
  subjectId: ID
  schoolTypeId: ID
  grade: number
  fundamentalCompetencies: Competency[]
  learningAreas: LearningArea[]
}

export interface Metadata {
  educationalGoalIds: ID[]
  crossReferenceIds: ID[]
  resourceIds: ID[]
}

export interface LearningArea extends Metadata {
  id: ID
  title: string
  estimatedLessons?: number
  learningAreas: LearningArea[]
  competencies: Competency[]
}

export interface Competency extends Metadata {
  id: ID
  description: RichText
  processCompetencyIds: ID[]
  contentDomainIds: ID[]
}

export interface Vocabulary {
  id: ID
  label: string
  entries: VocabularyEntry[]
}

export interface VocabularyEntry {
  id: ID
  label: string
  description?: string
}

export interface CurriculumReference {
  id: ID
  title: string
  code: string
  subjectId: ID
  schoolTypeId: ID
  grade: number
  url?: string
}

export interface Resource {
  id: ID
  title: string
  description?: string
  typeId: ID
  flagIds: ID[]
  attachments: Attachment[]
}

export interface Attachment {
  title: string
  url: string
  type: "file" | "link"
}
