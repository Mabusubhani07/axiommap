import type { ResearchSourceId } from '../data/researchSources';

export type SearchScope = 'all' | ResearchSourceId;

export interface UnifiedResearchResult {
  id: string;
  sourceId: ResearchSourceId;
  sourceLabel: string;
  providerNote: string;
  title: string;
  authors: string[];
  year: number | null;
  venue: string | null;
  type: string;
  abstract: string | null;
  url: string;
  pdfUrl?: string | null;
  doi?: string | null;
  citedByCount: number | null;
  topics: string[];
}

export interface UnifiedSearchResponse {
  query: string;
  scope: SearchScope;
  results: UnifiedResearchResult[];
  countsBySource: Partial<Record<ResearchSourceId, number>>;
  errors: string[];
}

// Reconstruct OpenAlex abstract_inverted_index into clean readable prose
function decodeOpenAlexAbstract(
  invertedIndex?: Record<string, number[]> | null
): string | null {
  if (!invertedIndex) return null;
  const entries = Object.entries(invertedIndex);
  if (entries.length === 0) return null;

  let maxPosition = 0;
  for (const [, positions] of entries) {
    for (const pos of positions) {
      if (pos > maxPosition) maxPosition = pos;
    }
  }

  const words = new Array<string>(maxPosition + 1);
  for (const [word, positions] of entries) {
    for (const pos of positions) {
      words[pos] = word;
    }
  }

  const text = words.filter(Boolean).join(' ').trim();
  return text.length > 0 ? text : null;
}

function stripHtml(input: string): string {
  return input
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .trim();
}

function formatWorkType(raw?: string | null): string {
  if (!raw) return 'Publication';
  switch (raw) {
    case 'journal-article':
    case 'article':
      return 'Journal Article';
    case 'proceedings-article':
      return 'Conference Paper';
    case 'preprint':
    case 'posted-content':
      return 'Preprint';
    case 'book-chapter':
      return 'Book Chapter';
    case 'book':
    case 'monograph':
      return 'Book';
    case 'review':
      return 'Review';
    default:
      return raw
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
  }
}

// 1. OpenAlex (Scholarly Literature / Citation Graph / arXiv Preprints)
async function fetchOpenAlex(
  query: string,
  mode: 'scholar' | 'semantic-scholar' | 'arxiv',
  limit: number,
  signal?: AbortSignal
): Promise<UnifiedResearchResult[]> {
  const params = new URLSearchParams({
    search: query,
    'per-page': String(limit),
  });

  if (mode === 'arxiv') {
    params.set('filter', 'primary_location.source.id:S4306400194');
  } else if (mode === 'semantic-scholar') {
    params.set('sort', 'cited_by_count:desc');
  }

  const res = await fetch(`https://api.openalex.org/works?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`OpenAlex returned HTTP ${res.status}`);
  }

  interface OpenAlexWork {
    id: string;
    doi?: string | null;
    display_name?: string;
    publication_year?: number | null;
    type?: string;
    cited_by_count?: number;
    abstract_inverted_index?: Record<string, number[]> | null;
    primary_location?: {
      landing_page_url?: string | null;
      pdf_url?: string | null;
      source?: { display_name?: string | null } | null;
    } | null;
    open_access?: { oa_url?: string | null } | null;
    authorships?: Array<{ author?: { display_name?: string } }>;
    topics?: Array<{ display_name?: string }>;
  }

  const data = (await res.json()) as { results?: OpenAlexWork[] };
  const items = data.results ?? [];

  const sourceLabel =
    mode === 'arxiv'
      ? 'arXiv'
      : mode === 'semantic-scholar'
        ? 'Semantic Scholar'
        : 'Google Scholar';

  const providerNote =
    mode === 'arxiv'
      ? 'arXiv Preprints via OpenAlex Open Index'
      : mode === 'semantic-scholar'
        ? 'High-Impact Citation Graph via OpenAlex'
        : 'Scholarly Literature via OpenAlex';

  return items
    .filter((item) => Boolean(item.display_name))
    .map((item) => {
      const cleanDoi = item.doi
        ? item.doi.replace(/^https?:\/\/doi\.org\//i, '')
        : null;
      const landingUrl =
        item.primary_location?.landing_page_url ||
        item.doi ||
        item.open_access?.oa_url ||
        item.id;

      return {
        id: `${mode}-${item.id}`,
        sourceId: mode,
        sourceLabel,
        providerNote,
        title: stripHtml(item.display_name!),
        authors: (item.authorships ?? [])
          .slice(0, 5)
          .map((a) => a.author?.display_name)
          .filter((name): name is string => Boolean(name)),
        year: item.publication_year ?? null,
        venue:
          item.primary_location?.source?.display_name ??
          (mode === 'arxiv' ? 'arXiv Preprint Server' : null),
        type: mode === 'arxiv' ? 'Preprint' : formatWorkType(item.type),
        abstract: decodeOpenAlexAbstract(item.abstract_inverted_index),
        url: landingUrl,
        pdfUrl: item.primary_location?.pdf_url ?? item.open_access?.oa_url ?? null,
        doi: cleanDoi,
        citedByCount:
          typeof item.cited_by_count === 'number' ? item.cited_by_count : null,
        topics: (item.topics ?? [])
          .slice(0, 4)
          .map((t) => t.display_name)
          .filter((name): name is string => Boolean(name)),
      };
    });
}

// 2. Crossref Open REST API (All DOIs + IEEE member:263)
async function fetchCrossref(
  query: string,
  mode: 'crossref' | 'ieee',
  limit: number,
  signal?: AbortSignal
): Promise<UnifiedResearchResult[]> {
  const params = new URLSearchParams({
    query,
    rows: String(limit),
    select:
      'DOI,title,author,container-title,publisher,type,URL,abstract,is-referenced-by-count,issued,published,subject',
  });

  if (mode === 'ieee') {
    params.set('filter', 'member:263');
  }

  const mailto = import.meta.env.VITE_CROSSREF_MAILTO as string | undefined;
  if (mailto && mailto.trim()) {
    params.set('mailto', mailto.trim());
  }

  const res = await fetch(`https://api.crossref.org/works?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`Crossref returned HTTP ${res.status}`);
  }

  interface RawCrossrefItem {
    DOI?: string;
    title?: string[];
    author?: Array<{ given?: string; family?: string; name?: string }>;
    'container-title'?: string[];
    publisher?: string;
    type?: string;
    URL?: string;
    abstract?: string;
    subject?: string[];
    'is-referenced-by-count'?: number;
    issued?: { 'date-parts'?: number[][] };
    published?: { 'date-parts'?: number[][] };
  }

  const data = (await res.json()) as {
    message?: { items?: RawCrossrefItem[] };
  };

  const items = data.message?.items ?? [];

  return items
    .filter((item) => Boolean(item.DOI && item.title?.[0]))
    .map((item) => {
      const doi = item.DOI!;
      const year =
        item.issued?.['date-parts']?.[0]?.[0] ??
        item.published?.['date-parts']?.[0]?.[0] ??
        null;

      const authors = (item.author ?? [])
        .slice(0, 5)
        .map((a) => a.name || [a.given, a.family].filter(Boolean).join(' '))
        .filter(Boolean);

      return {
        id: `${mode}-${doi}`,
        sourceId: mode,
        sourceLabel: mode === 'ieee' ? 'IEEE Xplore' : 'Crossref',
        providerNote:
          mode === 'ieee'
            ? 'IEEE Publications via Crossref Member Index'
            : 'Crossref Open DOI Registry',
        title: stripHtml(item.title![0]),
        authors,
        year,
        venue: item['container-title']?.[0] ?? item.publisher ?? null,
        type: formatWorkType(item.type),
        abstract: item.abstract ? stripHtml(item.abstract) : null,
        url: item.URL || `https://doi.org/${encodeURIComponent(doi)}`,
        doi,
        citedByCount:
          typeof item['is-referenced-by-count'] === 'number'
            ? item['is-referenced-by-count']
            : null,
        topics: (item.subject ?? []).slice(0, 4),
      };
    });
}

// 3. PubMed Official NCBI E-utilities API
async function fetchPubMed(
  query: string,
  limit: number,
  signal?: AbortSignal
): Promise<UnifiedResearchResult[]> {
  const searchParams = new URLSearchParams({
    db: 'pubmed',
    term: query,
    retmax: String(limit),
    retmode: 'json',
  });

  const searchRes = await fetch(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?${searchParams.toString()}`,
    { signal }
  );
  if (!searchRes.ok) {
    throw new Error(`PubMed search returned HTTP ${searchRes.status}`);
  }

  const searchData = (await searchRes.json()) as {
    esearchresult?: { idlist?: string[] };
  };
  const ids = searchData.esearchresult?.idlist ?? [];
  if (ids.length === 0) return [];

  const summaryParams = new URLSearchParams({
    db: 'pubmed',
    id: ids.join(','),
    retmode: 'json',
  });
  const summaryRes = await fetch(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?${summaryParams.toString()}`,
    { signal }
  );
  if (!summaryRes.ok) {
    throw new Error(`PubMed summary returned HTTP ${summaryRes.status}`);
  }

  interface PubMedDoc {
    uid?: string;
    title?: string;
    authors?: Array<{ name?: string }>;
    fulljournalname?: string;
    source?: string;
    pubdate?: string;
    pubtype?: string[];
    articleids?: Array<{ idtype?: string; value?: string }>;
  }

  const summaryData = (await summaryRes.json()) as {
    result?: Record<string, PubMedDoc>;
  };

  return ids
    .map((pmid) => summaryData.result?.[pmid])
    .filter((doc): doc is PubMedDoc => Boolean(doc && doc.title))
    .map((doc) => {
      const pmid = doc.uid ?? '';
      const yearMatch = doc.pubdate?.match(/\b(19|20)\d{2}\b/);
      const year = yearMatch ? Number(yearMatch[0]) : null;
      const doiEntry = doc.articleids?.find((entry) => entry.idtype === 'doi');

      return {
        id: `pubmed-${pmid}`,
        sourceId: 'pubmed',
        sourceLabel: 'PubMed',
        providerNote: 'NIH / National Library of Medicine (PubMed)',
        title: stripHtml(doc.title!),
        authors: (doc.authors ?? [])
          .slice(0, 5)
          .map((a) => a.name)
          .filter((name): name is string => Boolean(name)),
        year,
        venue: doc.fulljournalname || doc.source || 'PubMed Indexed Journal',
        type: doc.pubtype?.[0] || 'Biomedical Article',
        abstract: null,
        url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
        doi: doiEntry?.value ?? null,
        citedByCount: null,
        topics: ['Biomedical Literature', 'Life Sciences'],
      };
    });
}

// 4. Open Web Knowledge (Wikipedia Official CORS API)
async function fetchWebKnowledge(
  query: string,
  limit: number,
  signal?: AbortSignal
): Promise<UnifiedResearchResult[]> {
  const params = new URLSearchParams({
    action: 'query',
    list: 'search',
    srsearch: query,
    srlimit: String(limit),
    format: 'json',
    origin: '*',
  });

  const res = await fetch(`https://en.wikipedia.org/w/api.php?${params.toString()}`, {
    signal,
  });
  if (!res.ok) {
    throw new Error(`Web knowledge lookup returned HTTP ${res.status}`);
  }

  interface WikiSearchItem {
    pageid: number;
    title: string;
    snippet: string;
    timestamp?: string;
  }

  const data = (await res.json()) as {
    query?: { search?: WikiSearchItem[] };
  };

  const items = data.query?.search ?? [];

  return items.map((item) => {
    const year = item.timestamp
      ? Number(item.timestamp.slice(0, 4)) || null
      : null;
    const encodedTitle = encodeURIComponent(item.title.replace(/ /g, '_'));
    return {
      id: `google-wiki-${item.pageid}`,
      sourceId: 'google',
      sourceLabel: 'Web Knowledge',
      providerNote: 'Open Web Reference via Wikipedia API',
      title: item.title,
      authors: ['Open Web Reference'],
      year,
      venue: 'Wikipedia · Open Knowledge',
      type: 'Web Reference',
      abstract: stripHtml(item.snippet) + '...',
      url: `https://en.wikipedia.org/wiki/${encodedTitle}`,
      doi: null,
      citedByCount: null,
      topics: ['Open Web', 'Concept Overview'],
    };
  });
}

// Fetch full Wikipedia summary on demand inside the in-app Reader Modal
export async function fetchFullArticleSummary(
  result: UnifiedResearchResult,
  signal?: AbortSignal
): Promise<string | null> {
  if (result.sourceId === 'google' && result.url.includes('wikipedia.org/wiki/')) {
    const titleSlug = result.url.split('/wiki/')[1];
    if (!titleSlug) return result.abstract;
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${titleSlug}`,
      { signal }
    );
    if (!res.ok) return result.abstract;
    const data = (await res.json()) as { extract?: string };
    return data.extract || result.abstract;
  }

  if (result.sourceId === 'pubmed') {
    const pmid = result.id.replace('pubmed-', '');
    if (!pmid) return result.abstract;
    const res = await fetch(
      `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=${encodeURIComponent(pmid)}&retmode=xml`,
      { signal }
    );
    if (!res.ok) return result.abstract;
    const xml = await res.text();
    const matches = Array.from(
      xml.matchAll(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/gi)
    );
    if (matches.length === 0) return result.abstract;
    return matches.map((m) => stripHtml(m[1])).join('\n\n');
  }

  return result.abstract;
}

export async function searchAxiomMapInApp(
  rawQuery: string,
  scope: SearchScope = 'all',
  signal?: AbortSignal
): Promise<UnifiedSearchResponse> {
  const query = rawQuery.trim();
  if (!query) {
    return {
      query: '',
      scope,
      results: [],
      countsBySource: {},
      errors: [],
    };
  }

  const tasks: Array<{
    label: string;
    promise: Promise<UnifiedResearchResult[]>;
  }> = [];

  if (scope === 'all') {
    tasks.push(
      { label: 'Web Knowledge', promise: fetchWebKnowledge(query, 4, signal) },
      { label: 'IEEE Xplore', promise: fetchCrossref(query, 'ieee', 5, signal) },
      { label: 'Google Scholar', promise: fetchOpenAlex(query, 'scholar', 6, signal) },
      { label: 'arXiv', promise: fetchOpenAlex(query, 'arxiv', 5, signal) },
      {
        label: 'Semantic Scholar',
        promise: fetchOpenAlex(query, 'semantic-scholar', 4, signal),
      },
      { label: 'Crossref', promise: fetchCrossref(query, 'crossref', 4, signal) },
      { label: 'PubMed', promise: fetchPubMed(query, 4, signal) }
    );
  } else {
    switch (scope) {
      case 'google':
        tasks.push(
          { label: 'Web Knowledge', promise: fetchWebKnowledge(query, 8, signal) },
          { label: 'Scholarly Context', promise: fetchOpenAlex(query, 'scholar', 4, signal) }
        );
        break;
      case 'ieee':
        tasks.push({
          label: 'IEEE Xplore',
          promise: fetchCrossref(query, 'ieee', 12, signal),
        });
        break;
      case 'scholar':
        tasks.push({
          label: 'Google Scholar',
          promise: fetchOpenAlex(query, 'scholar', 12, signal),
        });
        break;
      case 'arxiv':
        tasks.push({
          label: 'arXiv',
          promise: fetchOpenAlex(query, 'arxiv', 12, signal),
        });
        break;
      case 'semantic-scholar':
        tasks.push({
          label: 'Semantic Scholar',
          promise: fetchOpenAlex(query, 'semantic-scholar', 12, signal),
        });
        break;
      case 'crossref':
        tasks.push({
          label: 'Crossref',
          promise: fetchCrossref(query, 'crossref', 12, signal),
        });
        break;
      case 'pubmed':
        tasks.push({
          label: 'PubMed',
          promise: fetchPubMed(query, 12, signal),
        });
        break;
    }
  }

  const settled = await Promise.allSettled(tasks.map((t) => t.promise));
  const combined: UnifiedResearchResult[] = [];
  const errors: string[] = [];

  settled.forEach((outcome, index) => {
    if (outcome.status === 'fulfilled') {
      combined.push(...outcome.value);
    } else {
      const reason = outcome.reason as Error | undefined;
      if (reason?.name === 'AbortError') return;
      errors.push(`${tasks[index].label}: ${reason?.message ?? 'Unavailable'}`);
    }
  });

  // Deduplicate by normalized title + sourceId so the same paper doesn't repeat in the same source
  const seen = new Set<string>();
  const deduped: UnifiedResearchResult[] = [];
  const countsBySource: Partial<Record<ResearchSourceId, number>> = {};

  for (const item of combined) {
    const key = `${item.sourceId}::${item.title.toLowerCase().slice(0, 80)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(item);
    countsBySource[item.sourceId] = (countsBySource[item.sourceId] ?? 0) + 1;
  }

  return {
    query,
    scope,
    results: deduped,
    countsBySource,
    errors,
  };
}
