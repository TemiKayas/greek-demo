import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import { createWorker } from 'tesseract.js';
import { convertPdfToImage } from './poppler-wrapper';
import { promises as fs } from 'fs';
import * as path from 'path';
import * as os from 'os';

// Helper to get pdfjsLib dynamically to avoid SSR issues with DOMMatrix
async function getPdfJsLib() {
  if (typeof window === 'undefined') {
    // Polyfill DOMMatrix for Node.js environment if missing
    // This is required for pdfjs-dist v4+ in non-browser environments
    if (!(global as any).DOMMatrix) {
        (global as any).DOMMatrix = class DOMMatrix {
            a: number; b: number; c: number; d: number; e: number; f: number;
            constructor(init?: number[]) {
                this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.e = 0; this.f = 0;
                if (Array.isArray(init) && init.length >= 6) {
                    [this.a, this.b, this.c, this.d, this.e, this.f] = init;
                }
            }
            
            // Basic method stubs to prevent crashes
            multiply() { return this; }
            translate() { return this; }
            scale() { return this; }
            rotate() { return this; }
            transformPoint(p: any) { return p; }
            inverse() { return this; }
            toString() { return `matrix(${this.a}, ${this.b}, ${this.c}, ${this.d}, ${this.e}, ${this.f})`; }
        };
    }
  }

  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  
  // Explicitly set worker source for Node.js environment
  // We use process.cwd() to get the correct absolute path in the Vercel Lambda environment
  if (typeof window === 'undefined') {
    const workerPath = path.join(process.cwd(), 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.worker.mjs');
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerPath;
  }
  
  return pdfjsLib;
}

// Interfaces
export interface PDFPage {
  pageNumber: number;
  text: string;
  hasImages: boolean;
  images: PDFImage[];
  metadata: {
    width: number;
    height: number;
    rotation: number;
  };
}
export interface PDFImage {
  pageNumber: number;
  data: Uint8Array;
  width: number;
  height: number;
  mimeType: string;
}
export interface PDFExtractionResult {
  pages: PDFPage[];
  totalPages: number;
  metadata: {
    title?: string;
    author?: string;
    subject?: string;
    keywords?: string;
  };
  fullText: string;
}

async function ocrPdfPage(pdfFilePath: string, pageNum: number, fileId: string): Promise<string> {
  console.log(`[PDF Extractor] OCR on page ${pageNum} via pdf-poppler...`);

  // We rely on Tesseract.js default worker resolution since it is marked as external
  // But we MUST provide a writable cache path for the language data
  const cachePath = path.join(os.tmpdir(), 'tesseract_cache');
  try {
    await fs.mkdir(cachePath, { recursive: true });
  } catch (e) {
    // Ignore if exists
  }

  let worker;
  try {
    worker = await createWorker('eng', 1, {
      cachePath,
      logger: m => console.log(`[Tesseract] ${m.status}: ${m.progress}`), // Optional: logging
    });
  } catch (error) {
    console.error(`[PDF Extractor] Failed to create Tesseract worker:`, error);
    throw new Error(`Tesseract initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  // Use fileId to ensure unique temp file names (prevents race conditions)
  const outPrefix = `pdf_page_ocr_${fileId}_${pageNum}`;
  const options = {
    format: 'png' as const,
    out_dir: os.tmpdir(),
    out_prefix: outPrefix,
    page: pageNum,
  };

  console.log(`[PDF Extractor DEBUG] Converting PDF page ${pageNum} with prefix: ${outPrefix}`);

  let imagePath: string;
  try {
    // convertPdfToImage now returns the actual path created by pdftocairo
    imagePath = await convertPdfToImage(pdfFilePath, options);
    console.log(`[PDF Extractor DEBUG] ✓ convertPdfToImage completed, file at: ${imagePath}`);
  } catch (error) {
    console.error(`[PDF Extractor DEBUG] ✗ convertPdfToImage failed:`, error);
    throw error;
  }

  const { data: { text } } = await worker.recognize(imagePath);
  console.log(`[PDF Extractor DEBUG] ✓ OCR recognition completed, extracted ${text.length} characters`);

  await fs.unlink(imagePath);
  await worker.terminate();

  return text;
}

export async function extractPDFWithPages(buffer: Buffer, fileId?: string): Promise<PDFExtractionResult> {
  const pdfjsLib = await getPdfJsLib();
  
  // Use fileId for unique temp file naming (prevents race conditions in parallel processing)
  const uniqueId = fileId || `${Date.now()}_${Math.random().toString(36).substring(7)}`;
  const tempFilePath = path.join(os.tmpdir(), `temp_pdf_${uniqueId}.pdf`);
  await fs.writeFile(tempFilePath, buffer);

  try {
    const typedArray = new Uint8Array(buffer);
    const loadingTask = pdfjsLib.getDocument({ data: typedArray, useSystemFonts: true });
    const pdf = await loadingTask.promise;
    const totalPages = pdf.numPages;

    const metadata = await pdf.getMetadata();
    const info = metadata.info as { [key: string]: string } | undefined;
    const pdfMetadata = {
      title: info?.Title,
      author: info?.Author,
      subject: info?.Subject,
      keywords: info?.Keywords,
    };

    const pages: PDFPage[] = [];
    let fullText = '';

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.0 });

      const textContent = await page.getTextContent();
      let pageText = textContent.items.map(item => (item as TextItem).str || '').join(' ').trim();

      // If text is minimal, perform OCR for this page
      if (pageText.length < 100) {
        console.log(`[PDF Extractor] Minimal text on page ${pageNum}. Performing OCR.`);
        pageText = await ocrPdfPage(tempFilePath, pageNum, uniqueId);
      }

      fullText += `

=== Page ${pageNum} ===

${pageText}`;

      const images: PDFImage[] = [];
      const hasImages = await detectImages(page, pdfjsLib);
      if (hasImages) {
        console.log(`[PDF Extractor] Extracting image from page ${pageNum} via system Poppler...`);
        // Use fileId to ensure unique temp file names (prevents race conditions)
        const outPrefix = `pdf_page_vision_${uniqueId}_${pageNum}`;
        const options = {
          format: 'png' as const,
          out_dir: os.tmpdir(),
          out_prefix: outPrefix,
          page: pageNum,
        };
        // convertPdfToImage now returns the actual path created by pdftocairo
        const imagePath = await convertPdfToImage(tempFilePath, options);
        const imageData = await fs.readFile(imagePath);
        images.push({
          pageNumber: pageNum,
          data: new Uint8Array(imageData),
          width: viewport.width,
          height: viewport.height,
          mimeType: 'image/png',
        });
        await fs.unlink(imagePath);
      }

      pages.push({
        pageNumber: pageNum,
        text: pageText,
        hasImages: images.length > 0,
        images,
        metadata: { width: viewport.width, height: viewport.height, rotation: viewport.rotation },
      });
      page.cleanup();
    }

    return { pages, totalPages, metadata: pdfMetadata, fullText: fullText.trim() };
  } catch (error) {
    console.error('[PDF Extractor] Error extracting PDF:', error);
    throw new Error(`Failed to extract PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
  } finally {
    // Check if file exists before trying to unlink to avoid errors in catch block
    try {
        await fs.access(tempFilePath);
        await fs.unlink(tempFilePath);
    } catch (e) {
        // File already deleted or never created
    }
  }
}

async function detectImages(page: any, pdfjsLib: any): Promise<boolean> {
  const ops = await page.getOperatorList();
  for (let i = 0; i < ops.fnArray.length; i++) {
    if (ops.fnArray[i] === pdfjsLib.OPS.paintImageXObject) {
      return true;
    }
  }
  return false;
}

/**
 * Detect section headings in text (heuristic-based)
 * Looks for patterns like:
 * - ALL CAPS headings
 * - "Chapter X"
 * - Numbered sections (1. 2. 3. or 1.1, 1.2, etc.)
 */
export function detectSectionHeading(text: string): string | null {
  const lines = text.split('\n').map((line) => line.trim());

  for (const line of lines.slice(0, 3)) {
    // Check first 3 lines
    // Skip empty lines
    if (!line) continue;

    // All caps line (likely a heading)
    if (line === line.toUpperCase() && line.length > 3 && line.length < 100) {
      return line;
    }

    // Chapter heading
    if (/^(chapter|section|part)\s+\d+/i.test(line)) {
      return line;
    }

    // Numbered section
    if (/^(\d+\.)+\s+[A-Z]/.test(line)) {
      return line;
    }
  }

  return null;
}