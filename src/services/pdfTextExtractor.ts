import * as pdfjsLib from 'pdfjs-dist';

// Configure PDF.js worker using Vite asset URL resolution
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export { pdfjsLib };

export async function extractPdfTextFromUrl(
  url: string,
  maxPages = 15
): Promise<string> {
  const loadingTask = pdfjsLib.getDocument({
    url,
    withCredentials: true,
  });
  const pdf = await loadingTask.promise;
  const pageLimit = Math.min(pdf.numPages, maxPages);
  const chunks: string[] = [];

  for (let p = 1; p <= pageLimit; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (pageText) {
      chunks.push(`[Page ${p}]\n${pageText}`);
    }
  }

  await pdf.cleanup();
  return chunks.join('\n\n');
}
