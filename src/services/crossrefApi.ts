export interface CrossrefWork {
  doi: string;
  title: string;
  authors: string[];
  year: number | null;
  containerTitle: string | null;
  publisher: string | null;
  type: string;
  url: string;
  citedByCount: number | null;
}

interface RawCrossrefAuthor {
  given?: string;
  family?: string;
  name?: string;
}

interface RawCrossrefItem {
  DOI?: string;
  title?: string[];
  author?: RawCrossrefAuthor[];
  'container-title'?: string[];
  publisher?: string;
  type?: string;
  URL?: string;
  'is-referenced-by-count'?: number;
  issued?: { 'date-parts'?: number[][] };
  published?: { 'date-parts'?: number[][] };
}

interface CrossrefApiResponse {
  message?: {
    'total-results'?: number;
    items?: RawCrossrefItem[];
  };
}

export interface CrossrefSearchResult {
  works: CrossrefWork[];
  totalResults: number;
}

export function formatCrossrefType(rawType: string): string {
  switch (rawType) {
    case 'journal-article':
      return 'Journal Article';
    case 'proceedings-article':
      return 'Conference Paper';
    case 'book-chapter':
      return 'Book Chapter';
    case 'posted-content':
      return 'Preprint';
    case 'monograph':
    case 'book':
      return 'Book';
    case 'dataset':
      return 'Dataset';
    default:
      return rawType
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
  }
}

export async function searchCrossrefWorks(
  query: string,
  options?: { rows?: number; signal?: AbortSignal }
): Promise<CrossrefSearchResult> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { works: [], totalResults: 0 };
  }

  const rows = options?.rows ?? 8;
  const params = new URLSearchParams({
    query: trimmed,
    rows: String(rows),
    select:
      'DOI,title,author,container-title,publisher,type,URL,is-referenced-by-count,issued,published',
  });

  const mailto = import.meta.env.VITE_CROSSREF_MAILTO as string | undefined;
  if (mailto && mailto.trim()) {
    params.set('mailto', mailto.trim());
  }

  const response = await fetch(
    `https://api.crossref.org/works?${params.toString()}`,
    {
      signal: options?.signal,
      headers: {
        Accept: 'application/json',
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      `Crossref lookup returned HTTP ${response.status}. You can still open official search results directly above.`
    );
  }

  const payload = (await response.json()) as CrossrefApiResponse;
  const items = payload.message?.items ?? [];
  const totalResults = payload.message?.['total-results'] ?? items.length;

  const works: CrossrefWork[] = items
    .filter((item) => Boolean(item.DOI && item.title?.[0]))
    .map((item) => {
      const doi = item.DOI!;
      const year =
        item.issued?.['date-parts']?.[0]?.[0] ??
        item.published?.['date-parts']?.[0]?.[0] ??
        null;

      const authors = (item.author ?? [])
        .slice(0, 4)
        .map((author) => {
          if (author.name) return author.name;
          return [author.given, author.family].filter(Boolean).join(' ');
        })
        .filter(Boolean);

      return {
        doi,
        title: item.title![0].replace(/<[^>]+>/g, '').trim(),
        authors,
        year,
        containerTitle: item['container-title']?.[0] ?? null,
        publisher: item.publisher ?? null,
        type: formatCrossrefType(item.type ?? 'scholarly-work'),
        url: item.URL || `https://doi.org/${encodeURIComponent(doi)}`,
        citedByCount:
          typeof item['is-referenced-by-count'] === 'number'
            ? item['is-referenced-by-count']
            : null,
      };
    });

  return { works, totalResults };
}
