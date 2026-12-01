export interface TextRun {
  t: string;
  b?: boolean;
  c?: boolean;
  u?: string;
}

export interface HeadingBlock {
  type: 'heading';
  level: 2 | 3;
  text: string;
  id: string;
  page: number;
}

export interface KickerBlock {
  type: 'kicker';
  text: string;
  page: number;
}

export interface ParagraphBlock {
  type: 'paragraph';
  runs: TextRun[];
  text: string;
  page: number;
}

export interface ListItem {
  runs: TextRun[];
  text: string;
  nested?: boolean;
}

export interface ListBlock {
  type: 'list';
  ordered: boolean;
  items: ListItem[];
  page: number;
}

export interface TableBlock {
  type: 'table';
  headers: string[];
  rows: string[][];
  page: number;
}

export interface CodeBlock {
  type: 'code';
  language: string;
  content: string;
  page: number;
}

export interface DiagramBlock {
  type: 'diagram';
  content: string;
  page: number;
}

export interface CorrectionLink {
  label: string;
  url: string;
}

export interface CorrectionBlock {
  type: 'correction';
  runs: TextRun[];
  text: string;
  links: CorrectionLink[];
  page: number;
}

export interface ChecklistItem {
  id: string;
  runs: TextRun[];
  text: string;
}

export interface ChecklistBlock {
  type: 'checklist';
  items: ChecklistItem[];
  page: number;
}

export interface QaPair {
  q: string;
  a: string;
}

export interface QaBlock {
  type: 'qa';
  items: QaPair[];
  page: number;
}

export interface TroubleshootingItem {
  issue: string;
  cause: string;
  fix: string;
}

export interface TroubleshootingBlock {
  type: 'troubleshooting';
  items: TroubleshootingItem[];
  page: number;
}

export type ContentBlock =
  | HeadingBlock
  | KickerBlock
  | ParagraphBlock
  | ListBlock
  | TableBlock
  | CodeBlock
  | DiagramBlock
  | CorrectionBlock
  | ChecklistBlock
  | QaBlock
  | TroubleshootingBlock;

export type SectionKind =
  | 'lesson'
  | 'lab'
  | 'troubleshooting'
  | 'review'
  | 'checklist'
  | 'companion'
  | 'capstone-phase';

export interface SectionSummary {
  id: string;
  code: string;
  title: string;
  kind: SectionKind;
  isIntuneSuite: boolean;
  startPage: number;
  endPage: number;
  checklistCount: number;
  scriptCount: number;
  qaCount: number;
}

export interface ModuleSection {
  id: string;
  code: string;
  title: string;
  fullTitle: string;
  kind: SectionKind;
  isIntuneSuite: boolean;
  startPage: number;
  endPage: number;
  blocks: ContentBlock[];
}

export interface ModuleManifest {
  id: string;
  number: number;
  code: string;
  title: string;
  subtitle: string;
  isCapstone: boolean;
  startPage: number;
  endPage: number;
  lessonCount: number;
  sectionCount: number;
  scriptCount: number;
  checklistCount: number;
  qaCount: number;
  correctionCount: number;
  sections: SectionSummary[];
}

export interface ModuleData {
  id: string;
  number: number;
  code: string;
  title: string;
  fullTitle: string;
  subtitle: string;
  isCapstone: boolean;
  startPage: number;
  endPage: number;
  introBlocks: ContentBlock[];
  sections: ModuleSection[];
}

export interface CourseManifest {
  title: string;
  subtitle: string;
  edition: string;
  totalPages: number;
  stats: {
    modules: number;
    capstonePhases: number;
    lessons: number;
    sections: number;
    scripts: number;
    checklists: number;
    qaItems: number;
    corrections: number;
    diagrams: number;
    tables: number;
    learnLinks: number;
  };
  modules: ModuleManifest[];
}

export interface ScriptEntry {
  id: string;
  title: string;
  language: string;
  content: string;
  moduleId: string;
  moduleCode: string;
  moduleTitle: string;
  sectionId: string;
  sectionCode: string;
  sectionTitle: string;
  page: number;
}

export interface QaEntry {
  id: string;
  question: string;
  answer: string;
  moduleId: string;
  moduleCode: string;
  moduleTitle: string;
  sectionId: string;
  sectionCode: string;
  sectionTitle: string;
  page: number;
}

export interface ChecklistRegistryEntry {
  id: string;
  text: string;
  moduleId: string;
  moduleCode: string;
  moduleTitle: string;
  sectionId: string;
  sectionTitle: string;
  page: number;
}

export interface CorrectionEntry {
  id: string;
  text: string;
  links: CorrectionLink[];
  moduleId: string;
  moduleCode: string;
  moduleTitle: string;
  sectionId: string;
  sectionCode: string;
  sectionTitle: string;
  page: number;
}

export interface LearnLinkEntry {
  url: string;
  label: string;
  moduleId: string;
  moduleCode: string;
  moduleTitle: string;
  sectionId: string;
  sectionTitle: string;
  page: number;
}

export interface ReferencesData {
  corrections: CorrectionEntry[];
  learnLinks: LearnLinkEntry[];
}

export interface SearchIndexEntry {
  moduleId: string;
  moduleCode: string;
  moduleTitle: string;
  sectionId: string;
  code: string;
  title: string;
  kind: SectionKind;
  page: number;
  snippet: string;
  keywords: string;
}
