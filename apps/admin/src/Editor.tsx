/// <reference types="vite/client" />
import { isDefaultStepName, setStepTranslation } from '@tmc/core';
import type { Draft, Lang } from './types';
import { CHOICES, missingFields, type MissingKey } from './fields';
import './editor.css';

interface Copy {
  ariaLabel: string;
  heading: string;
  requiredHint: string;
  requiredSr: string;
  requiredError: string;
  statusComplete: string;
  statusMissing: (count: number) => string;
  summaryPrefix: string;
  fields: Record<MissingKey | 'access' | 'area', string>;
  placeholders: {
    title: string;
    description: string;
    players: string;
    zone: string;
    item: string;
    step: string;
  };
  accessFree: string;
  accessPremium: string;
  addItem: string;
  addStep: string;
  remove: string;
  moveUp: string;
  moveDown: string;
  emptyList: string;
  itemLabel: (index: number) => string;
  stepLabel: (index: number) => string;
  stepNames: string;
  stepNamesHint: string;
}

const COPY: Record<Lang, Copy> = {
  pl: {
    ariaLabel: 'Edytor treści ćwiczenia',
    heading: 'Treść ćwiczenia',
    requiredHint: '* pole wymagane',
    requiredSr: 'pole wymagane',
    requiredError: 'To pole jest wymagane.',
    statusComplete: 'Komplet',
    statusMissing: (count) => `Braki: ${count}`,
    summaryPrefix: 'Uzupełnij wymagane pola:',
    fields: {
      title: 'Tytuł',
      description: 'Opis',
      players: 'Zawodnicy',
      phase: 'Dział', unit: 'Formacja', goal: 'Cel główny', age: 'Wiek', level: 'Poziom',
      format: 'Format', area: 'Wymiary pola', side: 'Strona', solutionType: 'Rodzaj rozwiązania', throwDirection: 'Kierunek wrzutu',
      rondoType: 'Rodzaj ronda', positional: 'Pozycyjne?', fieldShape: 'Kształt pola', board: 'Rysunek',
      zone: 'Strefa',
      steps: 'Kroki',
      coaching: 'Wskazówki trenerskie',
      mistakes: 'Najczęstsze błędy',
      easier: 'Progresje łatwiejsze',
      harder: 'Progresje trudniejsze',
      variants: 'Warianty',
      access: 'Dostęp',
    },
    placeholders: {
      title: 'np. Rondo 4v2 w kwadracie',
      description: 'Cel i przebieg ćwiczenia w 2–3 zdaniach',
      players: 'np. 6',
      zone: 'np. 20 × 20 m',
      item: 'Wpisz treść…',
      step: 'Opisz krok…',
    },
    accessFree: 'Darmowy',
    accessPremium: 'Premium',
    addItem: 'Dodaj pozycję',
    addStep: 'Dodaj krok',
    remove: 'Usuń',
    moveUp: 'Przenieś w górę',
    moveDown: 'Przenieś w dół',
    emptyList: 'Brak pozycji.',
    itemLabel: (index) => `Pozycja ${index}`,
    stepLabel: (index) => `Krok ${index}`,
    stepNames: 'Nazwy kroków na rysunku',
    stepNamesHint: 'Trenerzy, którzy używają TMC po angielsku lub hiszpańsku, zobaczą te nazwy. Puste pole zostawia polską nazwę.',
  },
  en: {
    ariaLabel: 'Exercise content editor',
    heading: 'Exercise content',
    requiredHint: '* required field',
    requiredSr: 'required field',
    requiredError: 'This field is required.',
    statusComplete: 'Complete',
    statusMissing: (count) => `Missing: ${count}`,
    summaryPrefix: 'Fill in the required fields:',
    fields: {
      title: 'Title',
      description: 'Description',
      players: 'Players',
      phase: 'Phase', unit: 'Unit', goal: 'Main goal', age: 'Age', level: 'Level',
      format: 'Format', area: 'Pitch size', side: 'Side', solutionType: 'Type of solution', throwDirection: 'Throw direction',
      rondoType: 'Rondo type', positional: 'Positional?', fieldShape: 'Area shape', board: 'Drawing',
      zone: 'Zone',
      steps: 'Steps',
      coaching: 'Coaching points',
      mistakes: 'Common mistakes',
      easier: 'Easier progressions',
      harder: 'Harder progressions',
      variants: 'Variants',
      access: 'Access',
    },
    placeholders: {
      title: 'e.g. 4v2 rondo in a square',
      description: 'Goal and flow of the exercise in 2–3 sentences',
      players: 'e.g. 6',
      zone: 'e.g. 20 × 20 m',
      item: 'Enter text…',
      step: 'Describe the step…',
    },
    accessFree: 'Free',
    accessPremium: 'Premium',
    addItem: 'Add item',
    addStep: 'Add step',
    remove: 'Remove',
    moveUp: 'Move up',
    moveDown: 'Move down',
    emptyList: 'No items yet.',
    itemLabel: (index) => `Item ${index}`,
    stepLabel: (index) => `Step ${index}`,
    stepNames: 'Step names on the drawing',
    stepNamesHint: 'Coaches who use TMC in English or Spanish see these names. An empty field keeps the Polish name.',
  },
  es: {
    ariaLabel: 'Editor de contenido del ejercicio',
    heading: 'Contenido del ejercicio',
    requiredHint: '* campo obligatorio',
    requiredSr: 'campo obligatorio',
    requiredError: 'Este campo es obligatorio.',
    statusComplete: 'Completo',
    statusMissing: (count) => `Faltan: ${count}`,
    summaryPrefix: 'Completa los campos obligatorios:',
    fields: {
      title: 'Título',
      description: 'Descripción',
      players: 'Jugadores',
      phase: 'Fase', unit: 'Unidad', goal: 'Objetivo principal', age: 'Edad', level: 'Nivel',
      format: 'Formato', area: 'Medidas del campo', side: 'Lado', solutionType: 'Tipo de solución', throwDirection: 'Dirección del saque',
      rondoType: 'Tipo de rondo', positional: '¿Posicional?', fieldShape: 'Forma del campo', board: 'Dibujo',
      zone: 'Zona',
      steps: 'Pasos',
      coaching: 'Puntos de entrenamiento',
      mistakes: 'Errores comunes',
      easier: 'Progresiones más fáciles',
      harder: 'Progresiones más difíciles',
      variants: 'Variantes',
      access: 'Acceso',
    },
    placeholders: {
      title: 'p. ej. Rondo 4v2 en un cuadrado',
      description: 'Objetivo y desarrollo del ejercicio en 2–3 frases',
      players: 'p. ej. 6',
      zone: 'p. ej. 20 × 20 m',
      item: 'Escribe el texto…',
      step: 'Describe el paso…',
    },
    accessFree: 'Gratuito',
    accessPremium: 'Premium',
    addItem: 'Añadir elemento',
    addStep: 'Añadir paso',
    remove: 'Eliminar',
    moveUp: 'Subir',
    moveDown: 'Bajar',
    emptyList: 'Sin elementos.',
    itemLabel: (index) => `Elemento ${index}`,
    stepLabel: (index) => `Paso ${index}`,
    stepNames: 'Nombres de los pasos del dibujo',
    stepNamesHint: 'Los entrenadores que usan TMC en inglés o español ven estos nombres. Un campo vacío deja el nombre en polaco.',
  },
};

function updateItem(items: string[], index: number, value: string): string[] {
  const next = items.slice();
  next[index] = value;
  return next;
}

function removeItem(items: string[], index: number): string[] {
  return items.filter((_, itemIndex) => itemIndex !== index);
}

function moveItem(items: string[], from: number, to: number): string[] {
  if (to < 0 || to >= items.length || from === to) return items;

  const next = items.slice();
  const [moved] = next.splice(from, 1);
  if (moved === undefined) return items;
  next.splice(to, 0, moved);
  return next;
}

function safeIdPart(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned || 'draft';
}

interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  copy: Copy;
  invalid: boolean;
  multiline?: boolean;
  rows?: number;
}

function TextField({
  id,
  label,
  value,
  placeholder,
  onChange,
  copy,
  invalid,
  multiline = false,
  rows = 3,
}: TextFieldProps) {
  const errorId = `${id}-error`;
  const sharedProps = {
    id,
    className: `adm-editor__input${multiline ? ' adm-editor__input--area' : ''}`,
    value,
    placeholder,
    'aria-required': true,
    'aria-invalid': invalid || undefined,
    'aria-describedby': invalid ? errorId : undefined,
  };

  return (
    <div className={`adm-editor__field${invalid ? ' adm-editor__field--invalid' : ''}`}>
      <label className="adm-editor__label" htmlFor={id}>
        {label}
        <span className="adm-editor__req" aria-hidden="true">
          {' '}
          *
        </span>
        <span className="adm-editor__sr-only"> ({copy.requiredSr})</span>
      </label>
      {multiline ? (
        <textarea
          {...sharedProps}
          rows={rows}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          {...sharedProps}
          type="text"
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {invalid && (
        <p className="adm-editor__error" id={errorId}>
          {copy.requiredError}
        </p>
      )}
    </div>
  );
}

interface ListEditorProps {
  id: string;
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  copy: Copy;
  placeholder: string;
  addLabel: string;
  itemLabel: (index: number) => string;
  invalid: boolean;
  multiline?: boolean;
}

function ListEditor({
  id,
  label,
  items,
  onChange,
  copy,
  placeholder,
  addLabel,
  itemLabel,
  invalid,
  multiline = false,
}: ListEditorProps) {
  const labelId = `${id}-label`;
  const errorId = `${id}-error`;

  return (
    <div
      className={`adm-editor__field adm-editor__group${invalid ? ' adm-editor__field--invalid' : ''}`}
      role="group"
      aria-labelledby={labelId}
      aria-describedby={invalid ? errorId : undefined}
      data-invalid={invalid ? 'true' : undefined}
    >
      <span className="adm-editor__label" id={labelId}>
        {label}
        <span className="adm-editor__req" aria-hidden="true">
          {' '}
          *
        </span>
        <span className="adm-editor__sr-only"> ({copy.requiredSr})</span>
      </span>

      {invalid && (
        <p className="adm-editor__error" id={errorId}>
          {copy.requiredError}
        </p>
      )}

      {items.length === 0 ? (
        <p className="adm-editor__empty">{copy.emptyList}</p>
      ) : (
        <ol className="adm-editor__list">
          {items.map((item, index) => {
            const itemName = itemLabel(index + 1);
            const inputProps = {
              className: `adm-editor__input adm-editor__item-input${
                multiline ? ' adm-editor__input--area' : ''
              }`,
              value: item,
              placeholder,
              'aria-label': itemName,
              'aria-invalid': invalid || undefined,
              'aria-describedby': invalid ? errorId : undefined,
              onChange: (event: { target: { value: string } }) =>
                onChange(updateItem(items, index, event.target.value)),
            };

            return (
              <li className="adm-editor__item" key={index}>
                <span className="adm-editor__num" aria-hidden="true">
                  {index + 1}
                </span>
                {multiline ? (
                  <textarea {...inputProps} rows={2} />
                ) : (
                  <input {...inputProps} type="text" />
                )}
                <div className="adm-editor__item-actions">
                  <button
                    type="button"
                    className="adm-editor__icon-btn"
                    onClick={() => onChange(moveItem(items, index, index - 1))}
                    disabled={index === 0}
                    aria-label={`${copy.moveUp}: ${itemName}`}
                    title={copy.moveUp}
                  >
                    <span aria-hidden="true">↑</span>
                  </button>
                  <button
                    type="button"
                    className="adm-editor__icon-btn"
                    onClick={() => onChange(moveItem(items, index, index + 1))}
                    disabled={index === items.length - 1}
                    aria-label={`${copy.moveDown}: ${itemName}`}
                    title={copy.moveDown}
                  >
                    <span aria-hidden="true">↓</span>
                  </button>
                  <button
                    type="button"
                    className="adm-editor__icon-btn adm-editor__icon-btn--danger"
                    onClick={() => onChange(removeItem(items, index))}
                    aria-label={`${copy.remove}: ${itemName}`}
                    title={copy.remove}
                  >
                    <span aria-hidden="true">✕</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <button
        type="button"
        className="adm-editor__add"
        onClick={() => onChange([...items, ''])}
      >
        <span aria-hidden="true">+</span> {addLabel}
      </button>
    </div>
  );
}

/** English and Spanish names of the named steps on the drawing. Optional, so it never blocks publishing. */
function StepNames({ draft, copy, id, onChange }: { draft: Draft; copy: Copy; id: string; onChange: (next: Draft) => void }) {
  const board = draft.board;
  // Unnamed steps ("Krok 2") are translated by the app itself.
  const named = board?.steps.filter((step) => !isDefaultStepName(step.name)) ?? [];
  if (!board || !named.length) return null;
  return (
    <div className="adm-editor__field adm-editor__group" role="group" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`}>
      <span className="adm-editor__label" id={`${id}-label`}>{copy.stepNames}</span>
      <p className="adm-editor__hint" id={`${id}-hint`}>{copy.stepNamesHint}</p>
      <ol className="adm-editor__list">
        {named.map((step) => (
          <li className="adm-editor__names" key={step.id}>
            <strong>{step.name}</strong>
            {(['en', 'es'] as const).map((language) => (
              <input
                key={language}
                type="text"
                className="adm-editor__input"
                lang={language}
                maxLength={200}
                value={step.names?.[language] ?? ''}
                placeholder={language.toUpperCase()}
                aria-label={`${step.name}, ${language.toUpperCase()}`}
                onChange={(event) => onChange({ ...draft, board: setStepTranslation(board, step.id, language, event.target.value) })}
              />
            ))}
          </li>
        ))}
      </ol>
    </div>
  );
}

export const fieldLabel = (key: MissingKey, kind: Draft['kind'], lang: Lang) =>
  COPY[lang].fields[key === 'zone' && kind !== 'throwin' ? 'area' : key];

export interface EditorProps {
  draft: Draft;
  lang: Lang;
  onChange: (next: Draft) => void;
}

export function Editor({ draft, lang, onChange }: EditorProps) {
  const copy = COPY[lang];
  const missing = missingFields(draft);
  const isMissing = (key: MissingKey) => missing.includes(key);
  const baseId = `adm-editor-${safeIdPart(draft.id)}`;

  const update = (changes: Partial<Draft>) => {
    onChange({ ...draft, ...changes });
  };

  return (
    <form
      className="adm-editor"
      aria-label={copy.ariaLabel}
      onSubmit={(event) => event.preventDefault()}
      noValidate
    >
      <header className="adm-editor__header">
        <div>
          <h2 className="adm-editor__title">{copy.heading}</h2>
          <p className="adm-editor__hint">{copy.requiredHint}</p>
        </div>
        <div
          className={`adm-editor__status ${
            missing.length === 0 ? 'adm-editor__status--ok' : 'adm-editor__status--missing'
          }`}
          role="status"
          aria-live="polite"
        >
          <span className="adm-editor__dot" aria-hidden="true" />
          {missing.length === 0 ? copy.statusComplete : copy.statusMissing(missing.length)}
        </div>
      </header>

      {missing.length > 0 && (
        <div className="adm-editor__summary">
          <span className="adm-editor__summary-text">{copy.summaryPrefix}</span>
          <ul className="adm-editor__chips">
            {missing.map((key) => (
              <li className="adm-editor__chip" key={key}>
                {fieldLabel(key, draft.kind, lang)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="adm-editor__row">
        <TextField
          id={`${baseId}-title`}
          label={copy.fields.title}
          value={draft.title}
          placeholder={draft.kind === 'rondo' ? copy.placeholders.title : copy.fields.title}
          onChange={(value) => update({ title: value })}
          copy={copy}
          invalid={isMissing('title')}
        />
        <div className="adm-editor__field">
          <label className="adm-editor__label" htmlFor={`${baseId}-access`}>
            {copy.fields.access}
          </label>
          <select
            id={`${baseId}-access`}
            className="adm-editor__input adm-editor__select"
            value={draft.access}
            onChange={(event) =>
              update({ access: event.target.value === 'premium' ? 'premium' : 'free' })
            }
          >
            <option value="free">{copy.accessFree}</option>
            <option value="premium">{copy.accessPremium}</option>
          </select>
        </div>
      </div>

      <TextField
        id={`${baseId}-description`}
        label={copy.fields.description}
        value={draft.description}
        placeholder={copy.placeholders.description}
        onChange={(value) => update({ description: value })}
        copy={copy}
        invalid={isMissing('description')}
        multiline
        rows={3}
      />

      <div className="adm-editor__cols">
        <TextField
          id={`${baseId}-players`}
          label={`${copy.fields.players} (${draft.kind === 'throwin' ? '1–11' : '2–30'})`}
          value={draft.players}
          placeholder={copy.placeholders.players}
          onChange={(value) => update({ players: value })}
          copy={copy}
          invalid={isMissing('players')}
        />
        {draft.kind === 'rondo' && (
          <TextField
            id={`${baseId}-format`}
            label={copy.fields.format}
            value={draft.format ?? ''}
            placeholder="4v2"
            onChange={(value) => update({ format: value })}
            copy={copy}
            invalid={isMissing('format')}
          />
        )}
        {draft.kind !== 'throwin' && (
          <TextField
            id={`${baseId}-zone`}
            label={copy.fields.area}
            value={draft.zone}
            placeholder={copy.placeholders.zone}
            onChange={(value) => update({ zone: value })}
            copy={copy}
            invalid={isMissing('zone')}
          />
        )}
      </div>

      <div className="adm-editor__cols">
        {CHOICES[draft.kind].map(({ field, options, required }) => (
          <div className="adm-editor__field" key={field}>
            <label className="adm-editor__label" htmlFor={`${baseId}-${field}`}>
              {copy.fields[field]}
              {required && <span className="adm-editor__req" aria-hidden="true"> *</span>}
            </label>
            <select
              id={`${baseId}-${field}`}
              className="adm-editor__input adm-editor__select"
              value={Object.keys(options).find((code) => code === draft[field]) ?? ''}
              aria-invalid={isMissing(field) || undefined}
              required={required}
              onChange={(event) => update({ [field]: event.target.value })}
            >
              <option value="">—</option>
              {Object.entries(options).map(([code, labels]) => (
                <option value={code} key={code}>{labels[lang]}</option>
              ))}
            </select>
          </div>
        ))}
      </div>

      <ListEditor
        id={`${baseId}-steps`}
        label={copy.fields.steps}
        items={draft.steps}
        onChange={(items) => update({ steps: items })}
        copy={copy}
        placeholder={copy.placeholders.step}
        addLabel={copy.addStep}
        itemLabel={copy.stepLabel}
        invalid={isMissing('steps')}
        multiline
      />

      <StepNames draft={draft} copy={copy} id={`${baseId}-step-names`} onChange={onChange} />

      <div className="adm-editor__cols">
        <ListEditor
          id={`${baseId}-coaching`}
          label={copy.fields.coaching}
          items={draft.coaching}
          onChange={(items) => update({ coaching: items })}
          copy={copy}
          placeholder={copy.placeholders.item}
          addLabel={copy.addItem}
          itemLabel={copy.itemLabel}
          invalid={isMissing('coaching')}
        />
        <ListEditor
          id={`${baseId}-mistakes`}
          label={copy.fields.mistakes}
          items={draft.mistakes}
          onChange={(items) => update({ mistakes: items })}
          copy={copy}
          placeholder={copy.placeholders.item}
          addLabel={copy.addItem}
          itemLabel={copy.itemLabel}
          invalid={isMissing('mistakes')}
        />
      </div>

      {draft.kind !== 'throwin' && (
        <div className="adm-editor__cols">
          <ListEditor
            id={`${baseId}-easier`}
            label={copy.fields.easier}
            items={draft.easier}
            onChange={(items) => update({ easier: items })}
            copy={copy}
            placeholder={copy.placeholders.item}
            addLabel={copy.addItem}
            itemLabel={copy.itemLabel}
            invalid={isMissing('easier')}
          />
          <ListEditor
            id={`${baseId}-harder`}
            label={copy.fields.harder}
            items={draft.harder}
            onChange={(items) => update({ harder: items })}
            copy={copy}
            placeholder={copy.placeholders.item}
            addLabel={copy.addItem}
            itemLabel={copy.itemLabel}
            invalid={isMissing('harder')}
          />
        </div>
      )}

      {draft.kind === 'throwin' && (
        <ListEditor
          id={`${baseId}-variants`}
          label={copy.fields.variants}
          items={draft.variants}
          onChange={(items) => update({ variants: items })}
          copy={copy}
          placeholder={copy.placeholders.item}
          addLabel={copy.addItem}
          itemLabel={copy.itemLabel}
          invalid={isMissing('variants')}
        />
      )}
    </form>
  );
}
