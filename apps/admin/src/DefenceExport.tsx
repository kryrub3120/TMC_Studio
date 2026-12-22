import { useState } from 'react';
import { defenceCsv } from './defence';
import type { Draft, Lang } from './types';

const copy = {
  pl: {
    title: 'Eksport do Defensopedii',
    hint: 'Uzupełnij wymagane pola po polsku, dodaj diagram i wpisz kod ćwiczenia. Pobierz oba pliki do importu. Eksport nie publikuje ćwiczenia.',
    csv: 'Pobierz CSV',
    board: 'Pobierz diagram JSON',
  },
  en: {
    title: 'Export to Defensopedia',
    hint: 'Complete the required fields in Polish, add a diagram and enter the drill code. Download both files for import. Exporting does not publish the drill.',
    csv: 'Download CSV',
    board: 'Download diagram JSON',
  },
  es: {
    title: 'Exportar a Defensopedia',
    hint: 'Completa los campos obligatorios en polaco, añade un diagrama e introduce el código. Descarga ambos archivos para importar. La exportación no publica el ejercicio.',
    csv: 'Descargar CSV',
    board: 'Descargar diagrama JSON',
  },
};

function download(name: string, type: string, data: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], { type }));
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function DefenceExport({
  draft,
  lang,
  complete,
}: {
  draft: Draft;
  lang: Lang;
  complete: boolean;
}) {
  const [code, setCode] = useState('');
  const t = copy[lang];
  const ready = complete && draft.board && /^D-\d{3}$/.test(code);
  return (
    <section className="adm-editor__field">
      <label className="adm-editor__label" htmlFor="defence-code">
        {t.title} · ID
      </label>
      <p className="adm-editor__hint">{t.hint}</p>
      <input
        id="defence-code"
        className="adm-editor__input"
        value={code}
        placeholder="D-001"
        maxLength={5}
        onChange={(event) => setCode(event.target.value.toUpperCase())}
      />
      <div className="adm-actions">
        <button
          type="button"
          className="adm-btn"
          disabled={!ready}
          onClick={() =>
            download(
              code + '.csv',
              'text/csv;charset=utf-8',
              defenceCsv(draft, code),
            )
          }
        >
          {t.csv}
        </button>
        <button
          type="button"
          className="adm-btn"
          disabled={!ready}
          onClick={() =>
            download(
              code + '.json',
              'application/json',
              JSON.stringify(draft.board),
            )
          }
        >
          {t.board}
        </button>
      </div>
    </section>
  );
}
