/** Help inside the account panel: search, common questions, topics and answers. */
import { useLayer } from './backStack.js';
import React, { useEffect, useState } from 'react';
import { useTranslation } from './i18n.js';
import { KeyCaps } from './KeyCaps.js';
import {
  HELP_TOPICS, TOP_QUESTIONS, questionsForPlan, searchHelp, type HelpCta, type HelpQuestion,
} from './helpContent.js';
import { findVisible, spotlight } from './spotlight.js';
import type { Plan } from './tutorialSteps.js';

export interface HelpPanelProps {
  plan: Plan;
  onCta: (cta: HelpCta) => void;
  shortcutOverrides?: Record<string, string>;
  onRestartTutorial?: () => void;
  onOpenShortcuts?: () => void;
  /** Leaves Focus, where many buttons are not on screen. */
  onLeaveFocus?: () => void;
  /** Gives the way one step back while a topic or an answer is open, and null on the first screen. */
  onDepth?: (back: (() => void) | null) => void;
}

const SUPPORT = 'mailto:support@tacticsmadeclear.store';
const row = 'flex min-h-12 w-full items-center gap-2 rounded-xl bg-surface2 px-3 py-2 text-left text-sm font-semibold text-text hover:bg-accent/10';
const more = 'flex min-h-11 items-center justify-center rounded-xl border border-border px-2 text-center text-[13px] font-semibold text-text hover:border-accent';
const heading = 'pt-1 text-xs font-semibold text-muted';
const primary = 'min-h-12 w-full rounded-2xl bg-accent px-3 text-sm font-bold text-[#062016] hover:bg-accent-hover';

export const HelpPanel: React.FC<HelpPanelProps> = ({
  plan, onCta, shortcutOverrides = {}, onRestartTutorial, onOpenShortcuts, onLeaveFocus, onDepth,
}) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<string | null>(null);
  const [answerId, setAnswerId] = useState<string | null>(null);
  useLayer(topic !== null, () => { setTopic(null); setAnswerId(null); });
  // One step back, shown by the panel around as its "← Help" at the top right.
  useEffect(() => {
    if (!answerId && !topic) return;
    onDepth?.(() => (answerId ? setAnswerId(null) : setTopic(null)));
    return () => onDepth?.(null);
  }, [answerId, topic, onDepth]);
  const fine = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: fine)').matches;

  const questions = questionsForPlan(plan);
  const answer = questions.find((item) => item.id === answerId);
  const found = query.trim()
    ? searchHelp(questions, query, t)
    : topic ? questions.filter((item) => item.topics.includes(topic)) : null;

  const list = (items: HelpQuestion[]) => (
    <div className="flex flex-col gap-1">
      {items.map((item) => (
        <button type="button" key={item.id} data-testid={`help-q-${item.id}`} className={row} onClick={() => setAnswerId(item.id)}>
          <span className="flex-1">{t(`helpPanel.q.${item.id}.q`)}</span>
          <span aria-hidden="true" className="text-muted">›</span>
        </button>
      ))}
    </div>
  );
  const show = (selector: string) => {
    const ring = () => {
      const element = findVisible(selector);
      if (element) spotlight(element, t('helpPanel.here'));
      return !!element;
    };
    if (ring() || !onLeaveFocus) return;
    onLeaveFocus();
    window.setTimeout(ring, 300);
  };

  if (answer) {
    const related = questions.filter((item) => item.id !== answer.id && item.topics.some((entry) => answer.topics.includes(entry))).slice(0, 3);
    return (
      <div className="space-y-3" data-testid="help-answer">
        <h3 className="text-xl font-bold leading-7 text-text">{t(`helpPanel.q.${answer.id}.q`)}</h3>
        <ol className="space-y-3">
          {Array.from({ length: answer.steps }, (_, index) => (
            <li key={index} className="flex gap-3 text-sm leading-6 text-text">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-extrabold text-accent">{index + 1}</span>
              <span className="pt-0.5">{t(`helpPanel.q.${answer.id}.s${index + 1}`)}</span>
            </li>
          ))}
        </ol>
        {answer.keys && fine && (
          <div className="flex flex-wrap gap-x-4 gap-y-2 rounded-2xl bg-surface2 px-3 py-3 text-sm text-text">
            {answer.keys.map(([id, key]) => (
              <span key={id} className="flex items-center gap-2">
                <KeyCaps shortcut={shortcutOverrides[id] ?? key} />{t(`shortcutNames.${id}`)}
              </span>
            ))}
          </div>
        )}
        {answer.show && <button type="button" data-testid="help-show" className={primary} onClick={() => show(answer.show!)}>{t('helpPanel.show')}</button>}
        {answer.cta && <button type="button" className={`${more} w-full`} onClick={() => onCta(answer.cta!)}>{t(`helpPanel.cta.${answer.cta}`)}</button>}
        {related.length > 0 && <><h4 className={heading}>{t('helpPanel.seeAlso')}</h4>{list(related)}</>}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} data-testid="help-search"
        aria-label={t('helpPanel.search')} placeholder={t('helpPanel.search')}
        className="min-h-12 w-full rounded-xl border border-border bg-surface2 px-3 text-base text-text placeholder:text-muted" />
      {topic && !query.trim() && <h3 className="text-base font-bold text-text">{t(`helpPanel.topics.${topic}`)}</h3>}
      {found && found.length > 0 && list(found)}
      {found && found.length === 0 && (
        <div className="space-y-3 rounded-2xl bg-surface2 p-4">
          <p className="font-semibold text-text">{t('helpPanel.emptyTitle')}</p>
          <p className="text-sm text-muted">{t('helpPanel.emptyText')}</p>
          <a href={SUPPORT} className={`${primary} flex items-center justify-center`}>{t('helpPanel.write')}</a>
        </div>
      )}
      {!found && <>
        <h3 className={heading}>{t('helpPanel.top')}</h3>
        {list(questions.filter((item) => TOP_QUESTIONS.includes(item.id)))}
        <h3 className={heading}>{t('helpPanel.topicsTitle')}</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {HELP_TOPICS.map((id) => (
            <button type="button" key={id} data-testid={`help-topic-${id}`} onClick={() => setTopic(id)}
              className="min-h-[52px] rounded-2xl bg-surface2 px-3 py-1.5 text-left text-[13px] font-semibold text-text hover:bg-accent/10">
              {t(`helpPanel.topics.${id}`)}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {onRestartTutorial && <button type="button" className={more} onClick={onRestartTutorial}>{t('helpPanel.tutorial')}</button>}
          {onOpenShortcuts && fine && <button type="button" className={more} data-testid="help-shortcuts" onClick={onOpenShortcuts}>{t('helpPanel.shortcuts')}</button>}
          <a href="/report-bug" target="_blank" rel="noopener noreferrer" className={more}>{t('helpPanel.report')}</a>
          <a href={SUPPORT} className={more}>{t('helpPanel.write')}</a>
        </div>
      </>}
    </div>
  );
};
