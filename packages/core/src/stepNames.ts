/**
 * Localized step names of imported library drills.
 *
 * The shared board diagram keeps the Polish `name` and optional `names` with
 * English and Spanish translations. The app copies the diagram with the step
 * names in the coach's language and without the translation field.
 */
import type { BoardDocument, Step } from './types.js';

export type StepNameLanguage = 'pl' | 'en' | 'es';

function translatedName(step: Step, language: StepNameLanguage): string {
  if (language !== 'en' && language !== 'es') return step.name;
  const names: unknown = step.names;
  if (typeof names !== 'object' || names === null || Array.isArray(names)) return step.name;
  const value = (names as Record<string, unknown>)[language];
  return typeof value === 'string' && value.trim() ? value.trim() : step.name;
}

/** Returns a copy of the document with step names in `language` and without `names`. */
export function localizeBoardSteps(document: BoardDocument, language: StepNameLanguage): BoardDocument {
  return {
    ...document,
    steps: document.steps.map((step) => {
      const copy: Step = { ...step, name: translatedName(step, language) };
      delete copy.names;
      return copy;
    }),
  };
}

/** Returns a copy of the document with one step name set in `language`. Empty text removes the translation. */
export function setStepTranslation(
  document: BoardDocument, stepId: string, language: 'en' | 'es', value: string,
): BoardDocument {
  return {
    ...document,
    steps: document.steps.map((step) => {
      if (step.id !== stepId) return step;
      const { names, ...rest } = step;
      const next = { ...names, [language]: value };
      if (!value) delete next[language];
      return Object.keys(next).length ? { ...rest, names: next } : rest;
    }),
  };
}
