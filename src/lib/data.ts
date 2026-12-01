import type {
  CourseManifest,
  ModuleData,
  ScriptEntry,
  QaEntry,
  ChecklistRegistryEntry,
  ReferencesData,
  SearchIndexEntry,
} from '../types/course';

const BASE_PATH = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

let manifestCache: CourseManifest | null = null;
const moduleCache = new Map<string, ModuleData>();
let scriptsCache: ScriptEntry[] | null = null;
let qaCache: QaEntry[] | null = null;
let checklistsCache: ChecklistRegistryEntry[] | null = null;
let referencesCache: ReferencesData | null = null;
let searchIndexCache: SearchIndexEntry[] | null = null;

async function fetchJson<T>(path: string): Promise<T> {
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  const url = `${BASE_PATH}${cleanPath}`;
  
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load ${url}: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function loadManifest(): Promise<CourseManifest> {
  if (manifestCache) return manifestCache;
  manifestCache = await fetchJson<CourseManifest>('data/manifest.json');
  return manifestCache;
}

export async function loadModule(moduleId: string): Promise<ModuleData> {
  const existing = moduleCache.get(moduleId);
  if (existing) return existing;
  const data = await fetchJson<ModuleData>(`data/${moduleId}.json`);
  moduleCache.set(moduleId, data);
  return data;
}

export async function loadScripts(): Promise<ScriptEntry[]> {
  if (scriptsCache) return scriptsCache;
  scriptsCache = await fetchJson<ScriptEntry[]>('data/scripts.json');
  return scriptsCache;
}

export async function loadQaDeck(): Promise<QaEntry[]> {
  if (qaCache) return qaCache;
  qaCache = await fetchJson<QaEntry[]>('data/qa.json');
  return qaCache;
}

export async function loadChecklists(): Promise<ChecklistRegistryEntry[]> {
  if (checklistsCache) return checklistsCache;
  checklistsCache = await fetchJson<ChecklistRegistryEntry[]>('data/checklists.json');
  return checklistsCache;
}

export async function loadReferences(): Promise<ReferencesData> {
  if (referencesCache) return referencesCache;
  referencesCache = await fetchJson<ReferencesData>('data/references.json');
  return referencesCache;
}

export async function loadSearchIndex(): Promise<SearchIndexEntry[]> {
  if (searchIndexCache) return searchIndexCache;
  searchIndexCache = await fetchJson<SearchIndexEntry[]>('data/search-index.json');
  return searchIndexCache;
}

export function getLanguageLabel(lang: string): string {
  switch (lang) {
    case 'powershell-graph':
      return 'PowerShell • Graph SDK';
    case 'powershell':
      return 'PowerShell';
    case 'kql':
      return 'KQL (Log Analytics)';
    case 'json':
      return 'JSON';
    case 'xml':
      return 'XML';
    case 'oma-uri':
      return 'OMA-URI / CSP';
    case 'http':
      return 'Microsoft Graph REST';
    case 'bash':
      return 'Bash / Shell';
    case 'cli':
      return 'Windows CLI';
    case 'entra-rule':
      return 'Entra Dynamic Rule';
    default:
      return 'Command / Config';
  }
}

export function getSectionKindLabel(kind: string): string {
  switch (kind) {
    case 'lesson':
      return 'Lesson';
    case 'lab':
      return 'Hands-On Lab';
    case 'troubleshooting':
      return 'Troubleshooting';
    case 'review':
      return 'Review & Q&A';
    case 'checklist':
      return 'Verification Checklist';
    case 'companion':
      return 'Study Companion';
    case 'capstone-phase':
      return 'Capstone Phase';
    default:
      return 'Section';
  }
}