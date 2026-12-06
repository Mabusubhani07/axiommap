export type ResearchSourceId =
  | 'google'
  | 'ieee'
  | 'scholar'
  | 'arxiv'
  | 'semantic-scholar'
  | 'crossref'
  | 'pubmed';

export type ResearchCategory =
  | 'All'
  | 'Computer Science & AI'
  | 'Engineering & Systems'
  | 'Physics & Mathematics'
  | 'Life Sciences & Medicine'
  | 'Interdisciplinary';

export type ResearchType =
  | 'All'
  | 'Peer-Reviewed Journals'
  | 'Conference Papers'
  | 'Preprints'
  | 'Biomedical Literature'
  | 'Citation Graphs'
  | 'Web Discovery';

export interface ResearchSource {
  id: ResearchSourceId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  homeUrl: string;
  buildSearchUrl: (query: string) => string;
  categories: ResearchCategory[];
  researchTypes: ResearchType[];
  badge: string;
  accentClass: string;
}

export const RESEARCH_SOURCES: ResearchSource[] = [
  {
    id: 'ieee',
    name: 'IEEE Xplore',
    shortName: 'IEEE Xplore',
    tagline: 'Engineering, computing & technical standards',
    description:
      'Digital library for electrical engineering, computer science, electronics, and peer-reviewed technical conference proceedings and standards.',
    homeUrl: 'https://ieeexplore.ieee.org/',
    buildSearchUrl: (query: string) =>
      `https://ieeexplore.ieee.org/search/searchresult.jsp?newsearch=true&queryText=${encodeURIComponent(query.trim())}`,
    categories: ['Computer Science & AI', 'Engineering & Systems'],
    researchTypes: ['Peer-Reviewed Journals', 'Conference Papers'],
    badge: 'Engineering & CS',
    accentClass: 'text-sky-300',
  },
  {
    id: 'scholar',
    name: 'Google Scholar',
    shortName: 'Google Scholar',
    tagline: 'Broad scholarly literature across disciplines',
    description:
      'Search peer-reviewed articles, theses, books, abstracts, and academic citations across universities, publishers, and repositories.',
    homeUrl: 'https://scholar.google.com/',
    buildSearchUrl: (query: string) =>
      `https://scholar.google.com/scholar?q=${encodeURIComponent(query.trim())}`,
    categories: [
      'Computer Science & AI',
      'Engineering & Systems',
      'Physics & Mathematics',
      'Life Sciences & Medicine',
      'Interdisciplinary',
    ],
    researchTypes: [
      'Peer-Reviewed Journals',
      'Conference Papers',
      'Citation Graphs',
    ],
    badge: 'Multidisciplinary',
    accentClass: 'text-blue-300',
  },
  {
    id: 'google',
    name: 'Google Search',
    shortName: 'Google Search',
    tagline: 'Direct global web discovery',
    description:
      'Search the open web directly for technical documentation, research institutions, whitepapers, datasets, and contemporary discussions.',
    homeUrl: 'https://www.google.com/',
    buildSearchUrl: (query: string) =>
      `https://www.google.com/search?q=${encodeURIComponent(query.trim())}`,
    categories: [
      'Computer Science & AI',
      'Engineering & Systems',
      'Physics & Mathematics',
      'Life Sciences & Medicine',
      'Interdisciplinary',
    ],
    researchTypes: ['Web Discovery'],
    badge: 'Open Web',
    accentClass: 'text-cyan-300',
  },
  {
    id: 'arxiv',
    name: 'arXiv',
    shortName: 'arXiv',
    tagline: 'Open-access scholarly preprints',
    description:
      'Open-access archive for rapid dissemination of research preprints in physics, mathematics, computer science, quantitative biology, and statistics.',
    homeUrl: 'https://arxiv.org/',
    buildSearchUrl: (query: string) =>
      `https://arxiv.org/search/?query=${encodeURIComponent(query.trim())}&searchtype=all`,
    categories: ['Computer Science & AI', 'Physics & Mathematics'],
    researchTypes: ['Preprints'],
    badge: 'Open Preprints',
    accentClass: 'text-indigo-300',
  },
  {
    id: 'semantic-scholar',
    name: 'Semantic Scholar',
    shortName: 'Semantic Scholar',
    tagline: 'Citation-linked scientific discovery',
    description:
      'Explore scientific literature with structured citation context, influential references, and paper-to-paper relationship graphs.',
    homeUrl: 'https://www.semanticscholar.org/',
    buildSearchUrl: (query: string) =>
      `https://www.semanticscholar.org/search?q=${encodeURIComponent(query.trim())}`,
    categories: [
      'Computer Science & AI',
      'Life Sciences & Medicine',
      'Interdisciplinary',
    ],
    researchTypes: ['Citation Graphs', 'Peer-Reviewed Journals', 'Conference Papers'],
    badge: 'Citation Graph',
    accentClass: 'text-sky-200',
  },
  {
    id: 'crossref',
    name: 'Crossref',
    shortName: 'Crossref',
    tagline: 'Official DOI registry & scholarly metadata',
    description:
      'Open scholarly infrastructure indexing Digital Object Identifiers (DOIs), journal articles, books, conference proceedings, and funding records.',
    homeUrl: 'https://search.crossref.org/',
    buildSearchUrl: (query: string) =>
      `https://search.crossref.org/search/works?q=${encodeURIComponent(query.trim())}&from_ui=yes`,
    categories: [
      'Computer Science & AI',
      'Engineering & Systems',
      'Physics & Mathematics',
      'Life Sciences & Medicine',
      'Interdisciplinary',
    ],
    researchTypes: ['Peer-Reviewed Journals', 'Conference Papers'],
    badge: 'DOI Registry',
    accentClass: 'text-blue-200',
  },
  {
    id: 'pubmed',
    name: 'PubMed',
    shortName: 'PubMed',
    tagline: 'Biomedical & life sciences literature',
    description:
      'Official National Library of Medicine index covering MEDLINE, life science journals, clinical studies, and online biomedical books.',
    homeUrl: 'https://pubmed.ncbi.nlm.nih.gov/',
    buildSearchUrl: (query: string) =>
      `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query.trim())}`,
    categories: ['Life Sciences & Medicine'],
    researchTypes: ['Biomedical Literature', 'Peer-Reviewed Journals'],
    badge: 'Biomedical',
    accentClass: 'text-teal-300',
  },
];

export const RESEARCH_CATEGORIES: ResearchCategory[] = [
  'All',
  'Computer Science & AI',
  'Engineering & Systems',
  'Physics & Mathematics',
  'Life Sciences & Medicine',
  'Interdisciplinary',
];

export const RESEARCH_TYPES: ResearchType[] = [
  'All',
  'Peer-Reviewed Journals',
  'Conference Papers',
  'Preprints',
  'Biomedical Literature',
  'Citation Graphs',
  'Web Discovery',
];

export interface TopicPreset {
  id: string;
  title: string;
  query: string;
  category: Exclude<ResearchCategory, 'All'>;
  summary: string;
  recommendedSources: ResearchSourceId[];
}

export const RESEARCH_TOPICS: TopicPreset[] = [
  {
    id: 'knowledge-graphs',
    title: 'Knowledge Graphs & Reasoning',
    query: 'knowledge graphs semantic reasoning',
    category: 'Computer Science & AI',
    summary:
      'Structured representations of entities, relationships, and multi-hop inference across complex domains.',
    recommendedSources: ['ieee', 'scholar', 'arxiv', 'semantic-scholar'],
  },
  {
    id: 'distributed-systems',
    title: 'Distributed Systems & Consensus',
    query: 'distributed systems fault tolerance consensus',
    category: 'Engineering & Systems',
    summary:
      'Fault-tolerant architectures, state replication, and coordination algorithms at scale.',
    recommendedSources: ['ieee', 'scholar', 'crossref', 'google'],
  },
  {
    id: 'quantum-information',
    title: 'Quantum Information Science',
    query: 'quantum error correction fault tolerant',
    category: 'Physics & Mathematics',
    summary:
      'Quantum algorithms, error-correcting codes, and physical qubit architectures.',
    recommendedSources: ['arxiv', 'scholar', 'crossref', 'ieee'],
  },
  {
    id: 'computational-biology',
    title: 'Computational Genomics & Bio-Systems',
    query: 'computational genomics protein structure modeling',
    category: 'Life Sciences & Medicine',
    summary:
      'Molecular modeling, sequence analysis, and systems biology across biomedical literature.',
    recommendedSources: ['pubmed', 'scholar', 'semantic-scholar', 'crossref'],
  },
  {
    id: 'visual-analytics',
    title: 'Information Visualization & HCI',
    query: 'visual analytics interactive network visualization',
    category: 'Interdisciplinary',
    summary:
      'Visual encodings, interactive graph exploration, and cognitive clarity for large information spaces.',
    recommendedSources: ['ieee', 'scholar', 'semantic-scholar', 'google'],
  },
  {
    id: 'complex-networks',
    title: 'Complex Networks & Topology',
    query: 'complex network topology community detection',
    category: 'Physics & Mathematics',
    summary:
      'Structural properties, clustering dynamics, and emergent pathways in interconnected systems.',
    recommendedSources: ['arxiv', 'crossref', 'scholar', 'semantic-scholar'],
  },
];

export function getResearchSource(id: ResearchSourceId): ResearchSource {
  return (
    RESEARCH_SOURCES.find((source) => source.id === id) ?? RESEARCH_SOURCES[0]
  );
}
