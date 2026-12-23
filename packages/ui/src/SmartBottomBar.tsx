/**
 * SmartBottomBar - Contextual bottom bar with 3 modes
 * 
 * Modes:
 * 1. Empty canvas: quick actions + onboarding hints
 * 2. Editing: undo/redo + element info
 * 3. Animation: playback controls + step timeline (inline, no nesting)
 * 
 * Never shows github/external links. Pure utility.
 */

import React, { useState, useRef, useCallback, useEffect, useLayoutEffect } from 'react';
import type { StepInfo, Duration } from './BottomStepsBar.js';
import { useTranslation } from './i18n.js';
import { StepDuration } from './StepDuration.js';
import { scrollHorizontalStrip } from './horizontalWheel.js';

export type { StepInfo, Duration };

// ─── Icons ────────────────────────────────────────────────────

const UndoIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="1 4 1 10 7 10" />
    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
  </svg>
);

const RedoIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="23 4 23 10 17 10" />
    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
  </svg>
);

const PlayerAddIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="9" cy="8" r="3" />
    <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
    <line x1="17" y1="9" x2="21" y2="9" />
    <line x1="19" y1="7" x2="19" y2="11" />
  </svg>
);

const BallAddIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="4" fill="currentColor" />
  </svg>
);

const ArrowAddIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

const SparklesIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" />
    <path d="M18.5 14.5L19 16l1.5.5-1.5.5-.5 1.5-.5-1.5L16 16.5l1.5-.5.5-1.5z" />
    <path d="M8 16l.5 1.5L10 18l-1.5.5-.5 1.5-.5-1.5L6 18l1.5-.5L8 16z" />
  </svg>
);

const LayersIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="12 2 22 8.5 12 15 2 8.5" />
    <polyline points="2 15.5 12 22 22 15.5" />
    <polyline points="2 11.5 12 18 22 11.5" />
  </svg>
);

// Animation icons (inline, no BottomStepsBar dependency)
const PlayIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <polygon points="5 3 19 12 5 21 5 3" />
  </svg>
);

const PauseIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="4" width="4" height="16" />
    <rect x="14" y="4" width="4" height="16" />
  </svg>
);

const SkipBackIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="19 20 9 12 19 4 19 20" fill="currentColor" />
    <line x1="5" y1="19" x2="5" y2="5" />
  </svg>
);

const SkipForwardIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="5 4 15 12 5 20 5 4" fill="currentColor" />
    <line x1="19" y1="5" x2="19" y2="19" />
  </svg>
);

const LoopIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="17 1 21 5 17 9" />
    <path d="M3 11V9a4 4 0 0 1 4-4h14" />
    <polyline points="7 23 3 19 7 15" />
    <path d="M21 13v2a4 4 0 0 1-4 4H3" />
  </svg>
);

// ─── Props ────────────────────────────────────────────────────

export interface SmartBottomBarProps {
  /** Elements count on canvas (0 = empty mode) */
  elementCount: number;
  
  /** Undo/Redo */
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  
  /** Quick actions (shown in empty mode) */
  onAddPlayer?: () => void;
  onAddBall?: () => void;
  onAddArrow?: () => void;
  onOpenPalette?: () => void;
  
  /** Animation mode — when steps > 1, shows playback inline */
  animationEnabled: boolean;
  steps?: StepInfo[];
  currentStepIndex?: number;
  isPlaying?: boolean;
  isLooping?: boolean;
  duration?: number;
  onStepSelect?: (index: number) => void;
  onAddStep?: () => void;
  onDeleteStep?: (index: number) => void;
  onDuplicateStep?: (index: number) => void;
  /** Move the step at `from` to position `to` (drag and drop, Alt+←/→). */
  onMoveStep?: (from: number, to: number) => void;
  onRenameStep?: (index: number, newName: string) => void;
  onPlay?: () => void;
  /** Opens the 2.5D show; without it the button is hidden. */
  onOpenShow?: () => void;
  onPause?: () => void;
  onPrevStep?: () => void;
  onNextStep?: () => void;
  onToggleLoop?: () => void;
  onDurationChange?: (duration: number) => void;
  /** How many times faster the animation plays. */
  speed?: number;
  /** Goes to the next speed; without it the button is hidden. */
  onSpeedChange?: () => void;
  /** Desktop (View A): numbered step buttons with names, mint active step and a labelled add button. */
  desktopRail?: boolean;
  
  /** Step counter for editing mode */
  stepInfo?: string;
  
  /** Reports the animation progress 0-1; the bar follows it without rendering again. */
  subscribeProgress?: (onProgress: (progress: number) => void) => () => void;

  /** Resizable height (px). Drag handle on top edge adjusts this. */
  height?: number;
  /** Min/max height for the drag handle (px) */
  minHeight?: number;
  maxHeight?: number;
  /** Called with the new height while/after dragging */
  onHeightChange?: (height: number) => void;
  /** Collapsed = thin strip, content hidden, click to expand */
  collapsed?: boolean;
  onToggleCollapsed?: () => void;

  /** Posting the animation; shown on a phone, wider screens have it in the top bar. */
  onShare?: () => void;

  /** Shown at the right end of the bar, for instance the zoom. */
  trailing?: React.ReactNode;

  /** App version shown in the compact footer-links row (e.g. '0.5.0') */
  version?: string;
  /** Called when a footer legal link is clicked (privacy/terms/cookies) */
  onNavigate?: (path: string) => void;
}

const DEFAULT_HEIGHT = 64;
const DEFAULT_MIN_HEIGHT = 56;
const DEFAULT_MAX_HEIGHT = 200;
const COLLAPSED_HEIGHT = 10;
/** Height of the slim footer-links row appended below the main controls row */
const FOOTER_ROW_HEIGHT = 22;

// ─── Quick Action Button ──────────────────────────────────────

const QuickActionBtn: React.FC<{
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  onClick?: () => void;
  accent?: boolean;
}> = ({ icon, label, shortcut, onClick, accent }) => (
  <button
    onClick={onClick}
    className={`
      flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium
      transition-all duration-fast active:scale-95
      ${accent
        ? 'bg-accent text-white hover:bg-accent-hover shadow-sm shadow-accent/20'
        : 'bg-surface2 text-muted hover:text-text hover:bg-border border border-border'
      }
    `}
  >
    <span className="w-4 h-4 shrink-0">{icon}</span>
    <span className="hidden sm:inline">{label}</span>
    {shortcut && (
      <span className="hidden md:inline ml-1 text-[10px] text-muted/60 font-mono">
        {shortcut}
      </span>
    )}
  </button>
);

// ─── Component ────────────────────────────────────────────────

const PlaybackProgress: React.FC<{
  step: number;
  steps: number;
  subscribe?: SmartBottomBarProps['subscribeProgress'];
}> = ({ step, steps, subscribe }) => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const show = (progress: number) => {
      if (ref.current) ref.current.style.transform = `scaleX(${(step + progress) / steps})`;
    };
    if (subscribe) return subscribe(show);
    show(0);
    return undefined;
  }, [step, steps, subscribe]);
  return <div ref={ref} className="h-full w-full origin-left bg-accent" />;
};

export const SmartBottomBar: React.FC<SmartBottomBarProps> = ({
  elementCount,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onAddPlayer,
  onAddBall,
  onAddArrow,
  onOpenPalette,
  animationEnabled,
  steps = [],
  currentStepIndex = 0,
  isPlaying = false,
  isLooping = false,
  duration = 0.8,
  onStepSelect,
  onAddStep,
  onDeleteStep,
  onDuplicateStep,
  onMoveStep,
  onRenameStep,
  onPlay,
  onOpenShow,
  onShare,
  onPause,
  onPrevStep,
  onNextStep,
  onToggleLoop,
  onDurationChange,
  speed = 1,
  onSpeedChange,
  desktopRail = false,
  stepInfo,
  subscribeProgress,
  height = DEFAULT_HEIGHT,
  minHeight = DEFAULT_MIN_HEIGHT,
  maxHeight = DEFAULT_MAX_HEIGHT,
  onHeightChange,
  collapsed = false,
  onToggleCollapsed,
  trailing,
  version,
  onNavigate,
}) => {
  const { t } = useTranslation();
  const isEmpty = elementCount === 0;
  const hasAnimation = animationEnabled && steps.length >= 1;
  /** Desktop rail focus ring; the global one is clipped by the scrolling step strip. */
  const desktopFocus = desktopRail
    ? 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface'
    : '';
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const endDrag = () => {
    setDragIndex(null);
    setDropIndex(null);
  };

  const handleChipKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (!onMoveStep || !e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    // Keep the board shortcuts (Alt+arrows change stroke width) out of this.
    e.preventDefault();
    e.stopPropagation();
    const target = index + (e.key === 'ArrowLeft' ? -1 : 1);
    if (target >= 0 && target < steps.length) onMoveStep(index, target);
  };

  const handleDoubleClick = (index: number, currentLabel: string) => {
    if (!onRenameStep) return;
    setEditingIndex(index);
    setEditValue(currentLabel || t('bottomSteps.defaultName', { number: index + 1 }));
  };

  const finishEditing = () => {
    if (editingIndex !== null && onRenameStep && editValue.trim()) {
      onRenameStep(editingIndex, editValue.trim());
    }
    setEditingIndex(null);
    setEditValue('');
  };

  const handleEditKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') finishEditing();
    else if (e.key === 'Escape') { setEditingIndex(null); setEditValue(''); }
  };

  // ─── Drag handle: resize bar height by dragging its top edge ───
  const dragStateRef = useRef<{ startY: number; startHeight: number } | null>(null);

  const handleResizeMouseMove = useCallback((e: MouseEvent) => {
    const drag = dragStateRef.current;
    if (!drag || !onHeightChange) return;
    // Bar is anchored to the bottom of the viewport, so dragging the top
    // edge UP (negative delta) should INCREASE the height.
    const delta = drag.startY - e.clientY;
    const next = Math.max(minHeight, Math.min(maxHeight, drag.startHeight + delta));
    onHeightChange(next);
  }, [onHeightChange, minHeight, maxHeight]);

  const handleResizeMouseUp = useCallback(() => {
    dragStateRef.current = null;
    window.removeEventListener('mousemove', handleResizeMouseMove);
    window.removeEventListener('mouseup', handleResizeMouseUp);
  }, [handleResizeMouseMove]);

  const handleResizeMouseDown = (e: React.MouseEvent) => {
    if (!onHeightChange || collapsed) return;
    e.preventDefault();
    dragStateRef.current = { startY: e.clientY, startHeight: height };
    window.addEventListener('mousemove', handleResizeMouseMove);
    window.addEventListener('mouseup', handleResizeMouseUp);
  };

  // Cleanup any leftover listeners on unmount
  useEffect(() => {
    return () => {
      window.removeEventListener('mousemove', handleResizeMouseMove);
      window.removeEventListener('mouseup', handleResizeMouseUp);
    };
  }, [handleResizeMouseMove, handleResizeMouseUp]);

  const activeChip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chip = activeChip.current;
    const strip = chip?.parentElement;
    if (!chip || !strip) return;
    const show = () => {
      const bounds = strip.getBoundingClientRect();
      const item = chip.getBoundingClientRect();
      if (item.width > bounds.width - 8) strip.scrollLeft += item.left - bounds.left;
      else if (item.right > bounds.right - 8) strip.scrollLeft += item.right - bounds.right + 8;
      else if (item.left < bounds.left) strip.scrollLeft -= bounds.left - item.left;
    };
    show();
    // The arrows beside the strip and the buttons in the step can take their room a moment later.
    if (typeof ResizeObserver !== 'function') return;
    const resized = new ResizeObserver(show);
    resized.observe(strip);
    resized.observe(chip);
    return () => resized.disconnect();
  }, [currentStepIndex, steps.length, editingIndex, collapsed, hasAnimation, isEmpty, desktopRail]);

  const strip = useRef<HTMLDivElement>(null);
  /** On which sides more steps are hidden. */
  const [hidden, setHidden] = useState({ before: false, after: false });
  useEffect(() => {
    const node = strip.current;
    if (!node) return;
    const measure = () => {
      const before = node.scrollLeft > 4;
      const after = node.scrollLeft + node.clientWidth < node.scrollWidth - 4;
      setHidden((old) => (old.before === before && old.after === after ? old : { before, after }));
    };
    measure();
    node.addEventListener('scroll', measure, { passive: true });
    const resized = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : undefined;
    resized?.observe(node);
    return () => {
      node.removeEventListener('scroll', measure);
      resized?.disconnect();
    };
  }, [steps, collapsed, hasAnimation, isEmpty, desktopRail]);
  const scrollSteps = (side: 'before' | 'after') => {
    const node = strip.current;
    node?.scrollBy({ left: (side === 'before' ? -0.8 : 0.8) * node.clientWidth, behavior: 'smooth' });
  };
  const moreSteps = (side: 'before' | 'after') => (hidden.before || hidden.after) && (
    <button type="button" data-testid={`steps-${side}`} disabled={!hidden[side]} onClick={() => scrollSteps(side)}
      aria-label={t(side === 'before' ? 'bottomSteps.earlier' : 'bottomSteps.later')}
      data-tip={t(side === 'before' ? 'bottomSteps.earlier' : 'bottomSteps.later')}
      className={`flex h-7 w-6 shrink-0 items-center justify-center rounded-md bg-surface2 text-text hover:bg-border disabled:opacity-30 ${desktopFocus} [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-9`}>
      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={side === 'before' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
      </svg>
    </button>
  );

  const barHeight = collapsed ? COLLAPSED_HEIGHT : height;

  return (
    <footer
      data-tour="timeline"
      className={`w-full shrink-0 flex flex-col relative bg-surface border-t border-border shadow-[0_-2px_12px_rgba(0,0,0,0.12)] z-bottombar overflow-hidden ${
        collapsed ? '' : '[@media(pointer:coarse)]:min-h-[68px]'
      }`}
      style={{ height: barHeight, transition: dragStateRef.current ? 'none' : 'height 0.15s ease-out' }}
    >
      {/* DRAG HANDLE — top edge, drag to resize the bar's height */}
      {onHeightChange && !collapsed && (
        <div
          onMouseDown={handleResizeMouseDown}
          className="absolute top-0 left-0 right-0 h-2 -translate-y-1/2 cursor-row-resize group flex items-center justify-center z-10"
          aria-label={t('smartBottom.resize')} data-tip={t('smartBottom.resize')}
        >
          <div className="w-10 h-1 rounded-full bg-border group-hover:bg-accent transition-colors" />
        </div>
      )}

      {/* COLLAPSE/EXPAND toggle — small tab centered on the top edge */}
      {onToggleCollapsed && (
        <button
          onClick={onToggleCollapsed}
          className="absolute top-0 right-3 -translate-y-full px-2 py-0.5 rounded-t-md bg-surface border border-border border-b-0 text-muted hover:text-text transition-colors text-[10px] z-10 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
          data-tip={collapsed ? t('smartBottom.expand') : t('smartBottom.collapse')}
          aria-label={collapsed ? t('smartBottom.expand') : t('smartBottom.collapse')}
        >
          {collapsed ? '▲' : '▼'}
        </button>
      )}

      {collapsed ? null : (<>
      <div className="flex-1 min-h-0 flex items-center justify-between gap-2 px-2 overflow-hidden">
      {/* LEFT: Undo/Redo (always visible) */}
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="p-1.5 rounded-md text-muted hover:text-text hover:bg-surface2 disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center shrink-0 [@media(pointer:coarse)]:w-11 [@media(pointer:coarse)]:h-11"
          aria-label={t('smartBottom.undo')} data-tip={t('smartBottom.undo')} data-tip-keys="undo"
        >
          <UndoIcon className="w-4 h-4" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className="p-1.5 rounded-md text-muted hover:text-text hover:bg-surface2 disabled:opacity-30 disabled:cursor-not-allowed transition-colors flex items-center justify-center shrink-0 [@media(pointer:coarse)]:w-11 [@media(pointer:coarse)]:h-11"
          aria-label={t('smartBottom.redo')} data-tip={t('smartBottom.redo')} data-tip-keys="redo"
        >
          <RedoIcon className="w-4 h-4" />
        </button>
      </div>

      {/* CENTER: Contextual content */}
      <div className="flex-1 flex items-center justify-center gap-2 overflow-x-auto min-w-0 px-2" onWheel={scrollHorizontalStrip}>
        {isEmpty ? (
          /* ─── MODE 1: Empty canvas — quick actions ─── */
          <div className="flex items-center gap-2 animate-fade-in">
            <QuickActionBtn
              icon={<PlayerAddIcon className="w-4 h-4" />}
              label={t('smartBottom.addPlayer')}
              shortcut="P"
              onClick={onAddPlayer}
              accent
            />
            <QuickActionBtn
              icon={<BallAddIcon className="w-4 h-4" />}
              label={t('smartBottom.addBall')}
              shortcut="B"
              onClick={onAddBall}
            />
            <QuickActionBtn
              icon={<ArrowAddIcon className="w-4 h-4" />}
              label={t('smartBottom.drawArrow')}
              shortcut="A"
              onClick={onAddArrow}
            />
            <div className="w-px h-6 bg-border mx-1 hidden sm:block" />
            <button
              onClick={onOpenPalette}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-muted hover:text-text hover:bg-surface2 transition-colors"
            >
              <SparklesIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('smartBottom.allCommands')}</span>
            </button>
          </div>
        ) : hasAnimation ? (
          /* ─── MODE 2: Animation (playback + step chips) ─── */
          <div data-tour="steps" className="flex items-center gap-1 w-full justify-center animate-fade-in">
            {/* Playback controls */}
            <div className="flex items-center gap-0.5 shrink-0">
              <button onClick={onPrevStep} disabled={currentStepIndex === 0}
                className={`p-1.5 rounded-md text-muted hover:text-text hover:bg-surface2 disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${desktopFocus} [@media(pointer:coarse)]:hidden`}
                aria-label={t('bottomSteps.previous')} data-tip={t('bottomSteps.previous')} data-tip-keys="prev-step">
                <SkipBackIcon className="w-3.5 h-3.5" />
              </button>
              <button onClick={isPlaying ? onPause : onPlay}
                className={`${onOpenShow && !desktopRail ? 'max-sm:hidden ' : ''}${
                  desktopRail
                    ? `h-8 max-h-full w-10 xl:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold bg-accent text-[#062016] hover:bg-accent-hover shadow-sm transition-colors ${desktopFocus}`
                    : 'p-1.5 rounded-md inline-flex items-center justify-center bg-accent text-[#062016] hover:bg-accent-hover transition-colors'
                } [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11`}
                data-tip={isPlaying ? t('bottomSteps.pause') : t('bottomSteps.play')}
                aria-label={isPlaying ? t('bottomSteps.pause') : t('bottomSteps.play')}>
                {isPlaying ? <PauseIcon className={desktopRail ? 'w-4 h-4 shrink-0' : 'w-3.5 h-3.5'} /> : <PlayIcon className={desktopRail ? 'w-4 h-4 shrink-0' : 'w-3.5 h-3.5'} />}
                {desktopRail && (
                  <span className="hidden xl:grid whitespace-nowrap" aria-hidden="true">
                    <span className={`col-start-1 row-start-1 ${isPlaying ? 'invisible' : ''}`}>{t('bottomSteps.play')}</span>
                    <span className={`col-start-1 row-start-1 ${isPlaying ? '' : 'invisible'}`}>{t('bottomSteps.pause')}</span>
                  </span>
                )}
              </button>
              {onOpenShow && !desktopRail && (
                <button onClick={onOpenShow} data-testid="open-show"
                  className="px-2 py-1 rounded-md text-xs font-semibold text-accent bg-accent/10 hover:bg-accent/20 transition-colors [@media(pointer:coarse)]:min-h-11"
                >
                  {t('show.open')}
                </button>
              )}
              {onShare && !desktopRail && (
                <button type="button" onClick={onShare} data-testid="bar-share"
                  className="sm:hidden ml-1 px-2 py-1 rounded-md text-xs font-semibold text-accent bg-accent/10 hover:bg-accent/20 transition-colors [@media(pointer:coarse)]:min-h-11"
                >
                  {t('sharePost.button')}
                </button>
              )}
              <button onClick={onNextStep} disabled={currentStepIndex === steps.length - 1}
                className={`p-1.5 rounded-md text-muted hover:text-text hover:bg-surface2 disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${desktopFocus} [@media(pointer:coarse)]:hidden`}
                aria-label={t('bottomSteps.next')} data-tip={t('bottomSteps.next')} data-tip-keys="next-step">
                <SkipForwardIcon className="w-3.5 h-3.5" />
              </button>
              <button onClick={onToggleLoop}
                className={`max-sm:hidden p-1.5 rounded-md transition-colors ${desktopFocus} [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 ${isLooping ? 'text-accent bg-accent/10' : 'text-muted hover:text-text hover:bg-surface2'}`}
                aria-label={t('bottomSteps.loop')} data-tip={t('bottomSteps.loop')} data-tip-keys="toggle-loop">
                <LoopIcon className="w-3.5 h-3.5" />
              </button>
              <StepDuration value={duration} onChange={onDurationChange} className="max-sm:hidden ml-1" />
              {onSpeedChange && (
                <button type="button" data-testid="playback-speed" onClick={onSpeedChange}
                  aria-label={t('bottomSteps.speed', { speed })} data-tip={t('bottomSteps.speed', { speed })}
                  className={`max-sm:hidden ml-1 min-w-8 rounded-md px-1.5 py-1 text-[11px] font-semibold tabular-nums transition-colors ${desktopFocus} [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 ${speed === 1 ? 'text-muted hover:text-text hover:bg-surface2' : 'text-accent bg-accent/10'}`}>
                  {speed}×
                </button>
              )}
            </div>

            {/* Divider */}
            <div className="w-px h-6 bg-border mx-1 shrink-0" />

            {/* Step chips (scrollable) */}
            {moreSteps('before')}
            <div ref={strip} data-testid="step-strip" className="flex items-center gap-1.5 overflow-x-auto scrollbar-none flex-1 pr-2 min-w-0 [&>:first-child]:ml-auto [&>:last-child]:mr-auto [@media(pointer:coarse)]:[&>:first-child]:ml-0" onWheel={scrollHorizontalStrip}>
              {steps.map((step, index) => {
                const isActive = index === currentStepIndex;
                const defaultName = t('bottomSteps.defaultName', { number: index + 1 });
                const label = step.label || defaultName;
                // A custom name gets a number badge; the default "Step 1" already carries the number.
                const showNumber = !!step.label && step.label !== defaultName;
                const actionsPadding = desktopRail
                  ? onDuplicateStep && steps.length > 1
                    ? 'pr-10'
                    : onDuplicateStep || steps.length > 1
                      ? 'pr-6'
                      : ''
                  : onDuplicateStep
                    ? '[@media(pointer:fine)]:pr-10 [@media(pointer:fine)]:group-hover:pr-11'
                    : onRenameStep
                      ? '[@media(pointer:fine)]:pr-6 [@media(pointer:fine)]:group-hover:pr-7'
                      : '';
                const chipClass = desktopRail
                  ? `flex h-8 max-h-full max-w-[220px] items-center gap-1.5 rounded-lg border px-2.5 2xl:pl-3 text-xs font-semibold transition-all duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${actionsPadding} ${
                      isActive
                        ? 'border-accent bg-accent text-[#062016] shadow-sm focus-visible:ring-[#062016]'
                        : 'border-border bg-surface2 text-text hover:bg-border focus-visible:ring-accent'
                    }`
                  : `px-2.5 py-1 [@media(pointer:coarse)]:min-h-11 max-w-[180px] truncate [@media(pointer:coarse)]:transition-colors [@media(pointer:coarse)]:px-3.5 [@media(pointer:coarse)]:text-[13px] rounded-full text-[11px] font-medium transition-all duration-fast
                        ${isActive ? 'bg-accent text-[#062016] font-semibold shadow-sm' : 'bg-surface2 text-text/80 hover:text-text hover:bg-border'}
                        ${actionsPadding}`;
                return (
                <div
                  key={step.id}
                  ref={index === currentStepIndex ? activeChip : undefined}
                  className={`group relative flex flex-shrink-0 items-center rounded-full transition-shadow ${
                    dropIndex === index && dragIndex !== null && dragIndex !== index ? 'ring-2 ring-accent' : ''
                  } ${dragIndex === index ? 'opacity-50' : ''}`}
                  draggable={!!onMoveStep && editingIndex === null && steps.length > 1}
                  onDragStart={(e) => {
                    setDragIndex(index);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(index));
                  }}
                  onDragOver={(e) => {
                    if (dragIndex === null) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    setDropIndex(index);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIndex !== null && dragIndex !== index) onMoveStep?.(dragIndex, index);
                    endDrag();
                  }}
                  onDragEnd={endDrag}
                  data-testid={`step-chip-${index}`}
                >
                  {editingIndex === index ? (
                    <input type="text" value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onBlur={finishEditing} onKeyDown={handleEditKeyDown}
                      autoFocus
                      className={desktopRail
                        ? 'h-8 max-h-full px-2.5 rounded-lg text-xs font-semibold bg-surface border border-accent outline-none text-text min-w-[80px] max-w-[160px]'
                        : 'px-2 py-1 rounded-full text-[11px] font-medium bg-surface border border-accent outline-none text-text min-w-[50px] max-w-[100px]'} />
                  ) : (
                    <button onClick={() => onStepSelect?.(index)}
                      onDoubleClick={() => handleDoubleClick(index, step.label)}
                      onKeyDown={(e) => handleChipKeyDown(e, index)}
                      data-tip={onMoveStep && steps.length > 1 ? t('bottomSteps.moveHint') : t('bottomSteps.rename')}
                      className={chipClass}
                      aria-label={label}
                      aria-description={showNumber ? defaultName : undefined}
                      aria-current={isActive ? "step" : undefined}>
                      {desktopRail ? (
                        <>
                          {showNumber && (
                            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
                              isActive ? 'bg-[#062016] text-accent' : 'bg-surface text-muted'
                            }`}>
                              {index + 1}
                            </span>
                          )}
                          <span className="max-w-[170px] truncate">{label}</span>
                        </>
                      ) : label}
                    </button>
                  )}
                  {editingIndex !== index && (
                    <div className={`absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5 transition-opacity duration-fast ${
                      desktopRail && isActive
                        ? 'opacity-100 pointer-events-auto'
                        : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto'
                    } ${
                      index === currentStepIndex
                        ? '[@media(pointer:coarse)]:static [@media(pointer:coarse)]:translate-y-0 [@media(pointer:coarse)]:opacity-100 [@media(pointer:coarse)]:pointer-events-auto'
                        : '[@media(pointer:coarse)]:hidden'
                    }`}>
                      {onDuplicateStep && (
                        <button onClick={(e) => { e.stopPropagation(); onDuplicateStep(index); }}
                          data-tip={t('bottomSteps.duplicate')} aria-label={t('bottomSteps.duplicate')}
                          className={`${desktopRail
                            ? `w-4 h-4 shrink-0 rounded-full flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
                                isActive
                                  ? 'text-[#062016]/75 hover:text-[#062016] hover:bg-[#062016]/10 focus-visible:ring-[#062016] focus-visible:ring-offset-accent'
                                  : 'text-muted hover:text-accent hover:bg-accent/10 focus-visible:ring-accent focus-visible:ring-offset-surface2'
                              }`
                            : 'w-3.5 h-3.5 shrink-0 rounded-full flex items-center justify-center text-muted hover:text-accent hover:bg-accent/10'
                          } [@media(pointer:coarse)]:w-11 [@media(pointer:coarse)]:h-11`}>
                          <svg className={`${desktopRail ? 'w-3 h-3' : 'w-2.5 h-2.5'} [@media(pointer:coarse)]:w-4 [@media(pointer:coarse)]:h-4`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></svg>
                        </button>
                      )}
                      {steps.length > 1 && (
                        <button onClick={(e) => { e.stopPropagation(); onDeleteStep?.(index); }}
                          data-tip={t('bottomSteps.delete')} data-tip-keys="delete-step" aria-label={t('bottomSteps.delete')}
                          className={`${desktopRail
                            ? `w-4 h-4 shrink-0 rounded-full flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
                                isActive
                                  ? 'text-[#062016]/75 hover:text-red-700 hover:bg-red-500/15 focus-visible:ring-[#062016] focus-visible:ring-offset-accent'
                                  : 'text-muted hover:text-red-400 hover:bg-red-500/10 focus-visible:ring-accent focus-visible:ring-offset-surface2'
                              }`
                            : 'w-3.5 h-3.5 shrink-0 rounded-full flex items-center justify-center text-muted hover:text-red-400 hover:bg-red-500/10'
                          } [@media(pointer:coarse)]:w-11 [@media(pointer:coarse)]:h-11`}>
                          <svg className={`${desktopRail ? 'w-2.5 h-2.5' : 'w-2 h-2'} [@media(pointer:coarse)]:w-4 [@media(pointer:coarse)]:h-4`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                        </button>
                      )}
                    </div>
                  )}
                </div>
                );
              })}
              {/* Add step */}
              {desktopRail ? (
                <button onClick={onAddStep}
                  className={`inline-flex h-8 w-8 max-h-full shrink-0 items-center justify-center gap-1 rounded-lg border border-dashed border-muted/70 px-0 text-xs font-semibold text-text/80 hover:border-accent hover:text-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent xl:w-auto xl:justify-start xl:px-2.5`}
                  aria-label={t('bottomSteps.add')} data-tip={t('bottomSteps.add')} data-tip-keys="add-step">
                  <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                  <span className="hidden whitespace-nowrap xl:inline">{t('bottomSteps.stepLabel')}</span>
                </button>
              ) : (
                <button onClick={onAddStep}
                  className="shrink-0 w-6 h-6 rounded-full border-2 border-dashed border-muted/70 text-text/80 hover:border-accent hover:text-accent transition-colors flex items-center justify-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                  aria-label={t('bottomSteps.add')} data-tip={t('bottomSteps.add')} data-tip-keys="add-step">
                  <svg className="w-3 h-3 [@media(pointer:coarse)]:h-4 [@media(pointer:coarse)]:w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                </button>
              )}
            </div>
            {moreSteps('after')}
          </div>
        ) : (
          /* ─── MODE 3: Editing without animation ─── */
          <div className="flex items-center gap-3 text-xs text-muted animate-fade-in">
            <LayersIcon className="w-3.5 h-3.5 text-accent" />
            <span className="tabular-nums">{t('smartBottom.elements', { count: elementCount })}</span>
            <span className="w-px h-4 bg-border" />
            <span>{stepInfo || t('smartBottom.editing')}</span>
          </div>
        )}
      </div>

      {/* RIGHT: Step counter (animation mode) */}
      {hasAnimation && (
        <div className="flex items-center gap-3 text-[11px] text-muted tabular-nums shrink-0 [@media(pointer:coarse)]:hidden">
          {/* Mini progress bar */}
          <div className={`w-16 h-1.5 bg-surface2 rounded-full overflow-hidden ${desktopRail ? 'hidden 2xl:block' : 'hidden md:block'}`}>
            <PlaybackProgress step={currentStepIndex} steps={steps.length} subscribe={subscribeProgress} />
          </div>
          <span className="hidden sm:block">{currentStepIndex + 1}/{steps.length}</span>
        </div>
      )}
      {trailing && <div className="flex shrink-0 items-center border-l border-border pl-1">{trailing}</div>}
      </div>

      {/* Compact footer-links row (merged from app Footer) */}
      <div
        className="shrink-0 flex items-center justify-center gap-3 px-3 text-[10px] text-muted border-t border-border/50 overflow-hidden"
        style={{ height: FOOTER_ROW_HEIGHT }}
      >
        <div className="flex items-center gap-1.5 truncate shrink-0">
          <span className="font-semibold text-text">TMC Studio</span>
          {version && <a href="/changelog" onClick={(e) => { if (onNavigate) { e.preventDefault(); onNavigate('/changelog'); } }} className="opacity-70 hover:text-accent">v{version}</a>}
        </div>
        <span className="hidden sm:inline w-px h-3 bg-border shrink-0" />
        <div className="hidden sm:flex items-center gap-3 shrink-0">
          <a href="/privacy" onClick={(e) => { if (onNavigate) { e.preventDefault(); onNavigate('/privacy'); } }} className="hover:text-text transition-colors cursor-pointer">
            {t('footer.privacy')}
          </a>
          <a href="/terms" onClick={(e) => { if (onNavigate) { e.preventDefault(); onNavigate('/terms'); } }} className="hover:text-text transition-colors cursor-pointer">
            {t('footer.terms')}
          </a>
          <a href="/cookies" onClick={(e) => { if (onNavigate) { e.preventDefault(); onNavigate('/cookies'); } }} className="hover:text-text transition-colors cursor-pointer">
            {t('footer.cookies')}
          </a>
          <a href="mailto:support@tacticsmadeclear.store" className="hover:text-text transition-colors">
            {t('footer.contact')}
          </a>
          <a href="/report-bug" onClick={(e) => { if (onNavigate) { e.preventDefault(); onNavigate('/report-bug'); } }} className="hover:text-text transition-colors">
            {t('footer.reportBug')}
          </a>
          <a href="https://x.com/tmcstudio" target="_blank" rel="noopener noreferrer" className="hover:text-text transition-colors" aria-label={t('footer.social.x')}>
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>
          <a href="https://www.linkedin.com/company/tmcstudio" target="_blank" rel="noopener noreferrer" className="hover:text-text transition-colors" aria-label={t('footer.social.linkedin')}>
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
            </svg>
          </a>
        </div>
      </div>
      </>)}
    </footer>
  );
};

export default SmartBottomBar;
