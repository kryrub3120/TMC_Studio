
/**
 * useExportController Hook
 *
 * Handles all export operations (PNG, GIF, PDF, SVG)
 * Centralizes entitlement checks for premium exports
 *
 * Part of PR-REFACTOR-2: Extract export logic from App.tsx
 */

import { logger } from '../lib/logger';
import { trackExport } from '../lib/analytics';
import type { PdfChoice } from '../stage/AnimationShow';
import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type Konva from 'konva';
import { isDefaultStepName, stepSeconds } from '@tmc/core';
import { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../store';
import { useUIStore } from '../store/useUIStore';
import { useEntitlements } from './useEntitlements';
import {
  exportGIF as exportGIFUtil,
  exportPDF as exportPDFUtil,
  exportSVG as exportSVGUtil,
  exportJPG as exportJPGUtil,
  boardCanvas,
  toGrey,
  markedBoard,
  markedCanvas,
} from '../utils/exportUtils';
import { usePlaybackStore } from '../store/usePlaybackStore';
import { buildGifTimeline } from '../utils/gifTimeline';
import { shownPitch } from '../utils/printView';
import { download, zipFiles } from '../stage/exportVideo';

/** Saved pictures are twice the board's own size, so they stay sharp on a phone and on paper. */
const EXPORT_PIXEL_RATIO = 2;

const GIF_MAX_WIDTH = 1000;

export interface UseExportControllerParams {
  stageRef: RefObject<Konva.Stage | null>;
  canvasWidth: number;
  canvasHeight: number;
  onOpenPricingModal: () => void;
  onOpenAuthModal: () => void;
}

export interface ExportController {
  exportPNG: () => void;
  exportAllSteps: () => Promise<void>;
  exportJPG: () => void;
  exportGIF: () => Promise<void>;
  /** All steps painted like the board, unless the save window says otherwise. */
  exportPDF: (choice?: Partial<PdfChoice>) => Promise<void>;
  exportSVG: () => Promise<void>;
}

/**
 * Hook that provides export functionality with entitlement checking
 */
export function useExportController(params: UseExportControllerParams): ExportController {
  const { stageRef, canvasWidth, canvasHeight, onOpenPricingModal, onOpenAuthModal } = params;
  const { t } = useTranslation();

  // Store selectors
  const boardDoc = useBoardStore((s) => s.document);
  const isPrintMode = useUIStore((s) => s.isPrintMode);
  const pitchColor = shownPitch(boardDoc.pitchSettings, isPrintMode).primaryColor;
  const currentStepIndex = useBoardStore((s) => s.currentStepIndex);
  const goToStep = useBoardStore((s) => s.goToStep);
  const stepDuration = useUIStore((s) => s.stepDuration);
  const showToast = useUIStore((s) => s.showToast);
  const showError = useUIStore((s) => s.showError);

  // Entitlements
  const { can } = useEntitlements();

  const board = useCallback(() => ({ width: canvasWidth, height: canvasHeight }), [canvasWidth, canvasHeight]);

  // I4: flaga przerwania długiej operacji eksportu po odmontowaniu widoku.
  // Pętla exportAllSteps sprawdza ją po każdym await i bezpiecznie przerywa.
  const isAbortedRef = useRef(false);
  useEffect(() => {
    isAbortedRef.current = false;
    return () => {
      isAbortedRef.current = true;
    };
  }, []);

  /**
   * Export current step as PNG — always at full board resolution
   */
  const exportPNG = useCallback(() => {
    if (!stageRef.current) {
      showError(t('exportToast.canvasNotReady'));
      return;
    }

    const dataUrl = markedBoard(stageRef.current, board(), EXPORT_PIXEL_RATIO, pitchColor);
    const link = document.createElement('a');
    link.download = `${boardDoc.name || 'tactics'}.png`;
    link.href = dataUrl;
    link.click();
    trackExport('png');
    showToast(t('exportToast.pngExported'));
  }, [stageRef, boardDoc.name, showToast, showError, board, pitchColor, t]);

  /**
   * Export all steps as separate PNGs — always at full board resolution
   */
  const exportAllSteps = useCallback(async () => {
    if (!stageRef.current) {
      showError(t('exportToast.canvasNotReady'));
      return;
    }

    const originalStep = currentStepIndex;
    const totalSteps = boardDoc.steps.length;

    showToast(t('exportToast.exportingSteps', { count: totalSteps }), undefined, 'info');

    const files: File[] = [];
    for (let i = 0; i < totalSteps; i++) {
      // Navigate to step
      goToStep(i);

      // Wait for render
      await new Promise((resolve) => setTimeout(resolve, 150));

      // I4: przerwij, jeśli widok został odmontowany w trakcie oczekiwania
      if (isAbortedRef.current || !stageRef.current) return;

      // Export PNG
      const dataUrl = markedBoard(stageRef.current, board(), EXPORT_PIXEL_RATIO, pitchColor);
      const blob = await (await fetch(dataUrl)).blob();
      files.push(new File([blob], `${boardDoc.name || 'tactics'}-step-${i + 1}.png`, { type: 'image/png' }));

      // I4: przerwij, jeśli widok został odmontowany w trakcie oczekiwania
      if (isAbortedRef.current) return;
    }
    // One archive, or the computer asks about every file.
    download(await zipFiles(files, boardDoc.name || 'tactics'));

    // Return to original step (tylko gdy nadal zamontowane)
    if (isAbortedRef.current) return;
    goToStep(originalStep);
    showToast(t('exportToast.exportedPngs', { count: totalSteps }));
  }, [stageRef, boardDoc.name, boardDoc.steps.length, currentStepIndex, goToStep, showToast, showError, board, pitchColor, t]);

  /**
   * Export animated GIF (needs a free account)
   */
  const exportGIF = useCallback(async () => {
    // Check entitlements
    if (can('exportAnimation') !== true) {
      onOpenAuthModal();
      showToast(t('exportToast.animationSignIn'), undefined, 'info');
      return;
    }

    if (!stageRef.current) {
      showError(t('exportToast.canvasNotReady'));
      return;
    }

    if (boardDoc.steps.length < 2) {
      showToast(t('exportToast.gifNeedSteps'), undefined, 'info');
      return;
    }

    const originalStep = currentStepIndex;
    const timeline = buildGifTimeline(boardDoc.steps.length, boardDoc.steps.slice(1).map((step) => stepSeconds(step, stepDuration)));
    showToast(t('exportToast.gifCreating'), undefined, 'info');

    // Dozens of frames: sharp enough for a phone, small enough to send.
    const gifPR = Math.min(EXPORT_PIXEL_RATIO, GIF_MAX_WIDTH / canvasWidth);

    // Keep the playback loop off while we drive progress manually.
    usePlaybackStore.getState().setIsExporting(true);
    useUIStore.setState({ isPlaying: true });

    const showFrame = async (stepIndex: number, progress: number) => {
      if (useBoardStore.getState().currentStepIndex !== stepIndex) {
        goToStep(stepIndex);
      }
      usePlaybackStore.getState().setAnimationProgress(progress);
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
    };

    try {
      await exportGIFUtil(
        async () => (stageRef.current ? markedBoard(stageRef.current, board(), gifPR, pitchColor) : ''),
        timeline,
        showFrame,
        { filename: boardDoc.name || 'tactics', stepDuration },
        (percent: number) => {
          if (percent === 20) showToast(t('exportToast.gifEncoding'), undefined, 'info');
        }
      );
      trackExport('gif');
      showToast(t('exportToast.gifExported'));
    } catch (error) {
      showError(t('exportToast.gifFailed'));
      logger.error('GIF export error:', error);
    } finally {
      useUIStore.setState({ isPlaying: false });
      usePlaybackStore.getState().setAnimationProgress(0);
      usePlaybackStore.getState().setIsExporting(false);
      goToStep(originalStep);
    }
  }, [can, onOpenAuthModal, stageRef, boardDoc.name, boardDoc.steps, currentStepIndex, goToStep, stepDuration, showToast, showError, board, pitchColor, t]);

  /**
   * Export multi-page PDF (Pro feature)
   */
  const exportPDF = useCallback(async (choice?: Partial<PdfChoice>) => {
    // Check entitlements
    const pdfAllowed = can('exportPDF');
    if (pdfAllowed !== true) {
      onOpenPricingModal();
      showToast(t('exportToast.pdfPro'), undefined, 'info');
      return;
    }

    if (!stageRef.current) {
      showError(t('exportToast.canvasNotReady'));
      return;
    }

    const originalStep = currentStepIndex;
    showToast(t('exportToast.pdfCreating'), undefined, 'info');
    const look = choice?.look ?? (isPrintMode ? 'print' : 'color');
    const paper = shownPitch(boardDoc.pitchSettings, look !== 'color').primaryColor;

    try {
      // The board is painted the chosen way only while its pages are taken.
      if (choice?.look) useUIStore.setState({ exportLook: choice.look });
      await exportPDFUtil(
        async () => {
          await new Promise((r) => setTimeout(r, 50));
          if (!stageRef.current) return '';
          const picture = boardCanvas(stageRef.current, board(), EXPORT_PIXEL_RATIO);
          if (look === 'bw') toGrey(picture);
          return picture.toDataURL();
        },
        goToStep,
        choice?.steps ?? boardDoc.steps.length,
        {
          filename: boardDoc.name || 'tactics',
          background: paper,
          perPage: choice?.perPage,
          describeStep: (index) => {
            const name = boardDoc.steps[index]?.name;
            return {
              counter: boardDoc.steps.length > 1 ? t('exportToast.pdfStep', { current: index + 1, total: boardDoc.steps.length }) : '',
              caption: isDefaultStepName(name) ? '' : name,
            };
          },
        }
      );
      trackExport('pdf');
      showToast(t('exportToast.pdfExported'));
    } catch (error) {
      showError(t('exportToast.pdfFailed'));
      logger.error('PDF export error:', error);
    } finally {
      useUIStore.setState({ exportLook: null });
    }

    goToStep(originalStep);
  }, [can, onOpenPricingModal, stageRef, boardDoc.name, boardDoc.steps, currentStepIndex, goToStep, showToast, showError, board, isPrintMode, t]);

  /**
   * Export as SVG
   */
  const exportSVG = useCallback(async () => {
    if (!stageRef.current) {
      showError(t('exportToast.canvasNotReady'));
      return;
    }

    try {
      const stage = stageRef.current;
      const picture = markedCanvas(stage, board(), EXPORT_PIXEL_RATIO, pitchColor);
      await exportSVGUtil(
        { toDataURL: () => picture.toDataURL() },
        picture.width / EXPORT_PIXEL_RATIO,
        picture.height / EXPORT_PIXEL_RATIO,
        { filename: boardDoc.name || 'tactics' }
      );
      trackExport('svg');
      showToast(t('exportToast.svgExported'));
    } catch (error) {
      showError(t('exportToast.svgFailed'));
      logger.error('SVG export error:', error);
    }
  }, [stageRef, board, boardDoc.name, showToast, showError, pitchColor, t]);

  /**
   * Export current step as JPG — always at full board resolution
   */
  const exportJPG = useCallback(() => {
    if (!stageRef.current) {
      showError(t('exportToast.canvasNotReady'));
      return;
    }
    const stage = stageRef.current;
    exportJPGUtil({ toDataURL: ({ pixelRatio }) => markedBoard(stage, board(), pixelRatio, pitchColor) }, { filename: boardDoc.name || 'tactics', pixelRatio: EXPORT_PIXEL_RATIO });
    showToast(t('exportToast.jpgExported'));
  }, [stageRef, boardDoc.name, showToast, showError, board, pitchColor, t]);

  return {
    exportPNG,
    exportAllSteps,
    exportJPG,
    exportGIF,
    exportPDF,
    exportSVG,
  };
}
