import { afterEach, describe, expect, it, vi } from 'vitest';
import type { jsPDF } from 'jspdf';
import { deliverPdf } from './pdfPage';

describe('deliverPdf', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('saves the file when the browser cannot show a PDF to print', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
    vi.stubGlobal('navigator', { pdfViewerEnabled: false });
    const save = vi.fn();
    deliverPdf({ save } as unknown as jsPDF, 'konspekt', true);
    expect(save).toHaveBeenCalledWith('konspekt.pdf');
  });
});
