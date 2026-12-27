/** Offers: one form, the PDF exactly as it will be sent, and the list. Main admin only; the server checks. */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { CloudSession } from "./cloud";
import { OFFERS_COPY, type OffersCopy } from "./offersCopy";
import type { Lang } from "./types";

type Template = keyof OffersCopy["templates"];

interface OfferData {
  template: Template; lang: Lang; club: string; contact: string; email: string; price: number; currency: string; vat: "br" | "ne";
  from: string; until: string; intro: string; points: boolean[]; teams: number; coaches: number;
}
interface Row { id: string; data: OfferData; status: keyof OffersCopy["status"]; created_at: string; sent_at: string | null }
interface Signature { names: Record<Lang, string>; line: string; phone: string; email: string }
interface Listed {
  offers: Row[];
  signature: Signature;
  templates: Record<Template, { intro: Record<Lang, string>; points: Record<Lang, string[]> }>;
  blocked: Template[];
}

const LANGS: Lang[] = ["pl", "en", "es"];

const problemText = (copy: OffersCopy, error: unknown) => copy.errors[(error as { code?: string }).code ?? ""] ?? copy.errors.failed!;

const isoDay = (shift: number) => new Date(Date.now() + shift * 86_400_000).toISOString().slice(0, 10);

const blank = (lang: Lang, intro: string): OfferData => ({
  template: "team", lang, club: "", contact: "", email: "", price: 0, currency: lang === "pl" ? "PLN" : "EUR", vat: "br",
  from: isoDay(0), until: isoDay(30), intro, points: [true, true, true, true], teams: 4, coaches: 8,
});

const pdfUrl = (base64: string) =>
  URL.createObjectURL(new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], { type: "application/pdf" }));

export function Offers({ lang, session }: { lang: Lang; session: CloudSession }) {
  const copy = OFFERS_COPY[lang];
  const [listed, setListed] = useState<Listed | null>(null);
  const [form, setForm] = useState<OfferData | null>(null);
  /** The saved draft behind the form; `dirty` means the form has moved on since. */
  const [draft, setDraft] = useState<{ id: string | null; dirty: boolean }>({ id: null, dirty: true });
  const [preview, setPreview] = useState<{ url: string; file: string; mail: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    const next = await session.offers<Listed>({ action: "list" });
    setListed(next);
    setForm((current) => current ?? blank(lang, next.templates.team.intro[lang]));
  }, [session, lang]);
  useEffect(() => {
    load().catch((error) => setProblem(problemText(OFFERS_COPY[lang], error)));
  }, [load, lang]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setProblem(null);
    setNote(null);
    try {
      await task();
    } catch (error) {
      setProblem(problemText(copy, error));
      await load().catch(() => undefined);
    } finally {
      setBusy(false);
    }
  };

  if (!listed || !form) return problem ? <p className="adm-ov-alert" role="alert">{problem}</p> : null;

  const set = (change: Partial<OfferData>) => {
    const next = { ...form, ...change };
    // A new template or language brings its own introduction, unless the old one was rewritten.
    if (change.template || change.lang) {
      const untouched = form.intro === listed.templates[form.template].intro[form.lang];
      if (untouched) next.intro = listed.templates[next.template].intro[next.lang];
    }
    setForm(next);
    setDraft({ ...draft, dirty: true });
    setPreview(null);
  };

  const open = (row: Row, copyOf: boolean) => {
    setForm(copyOf ? { ...row.data, from: isoDay(0), until: isoDay(30) } : row.data);
    setDraft(copyOf ? { id: null, dirty: true } : { id: row.id, dirty: false });
    setPreview(null);
    setNote(null);
  };

  const save = async () => {
    const { id } = await session.offers<{ id: string }>({ action: "save", offer: form, ...(draft.id ? { id: draft.id } : {}) });
    setDraft({ id, dirty: false });
    return id;
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const result = await session.offers<{ pdf: string; file: string; text: string; subject: string }>({ action: "preview", offer: form });
      setPreview({ url: pdfUrl(result.pdf), file: result.file, mail: `${result.subject}\n\n${result.text}` });
    });
  };

  // What is sent is what was last previewed: any change takes the preview away.
  const send = () => {
    if (!window.confirm(copy.confirmSend(form.email))) return;
    void run(async () => {
      const id = draft.dirty || !draft.id ? await save() : draft.id;
      await session.offers({ action: "send", id });
      setForm(blank(lang, listed.templates.team.intro[lang]));
      setDraft({ id: null, dirty: true });
      setPreview(null);
      setNote(copy.sent);
      await load();
    });
  };

  const download = (row: Row) => run(async () => {
    const result = await session.offers<{ pdf: string; file: string }>({ action: "file", id: row.id });
    const link = document.createElement("a");
    link.href = pdfUrl(result.pdf);
    link.download = result.file;
    link.click();
    URL.revokeObjectURL(link.href);
  });

  const act = (payload: Record<string, unknown>) => run(async () => {
    await session.offers(payload);
    if (payload.action === "delete" && payload.id === draft.id) setDraft({ id: null, dirty: true });
    await load();
  });

  const text = (label: string, key: "club" | "contact" | "email" | "from" | "until", type = "text", required = true, max = 80) => (
    <label className="adm-ov-field">
      <span className="adm-ov-muted">{label}</span>
      <input type={type} required={required} maxLength={max} value={form[key]} onChange={(event) => set({ [key]: event.target.value })} />
    </label>
  );
  const number = (label: string, key: "price" | "teams" | "coaches", min: number) => (
    <label className="adm-ov-field">
      <span className="adm-ov-muted">{label}</span>
      <input type="number" required min={min} step={1} value={form[key] || (key === "price" ? "" : 0)} onChange={(event) => set({ [key]: Math.round(Number(event.target.value)) })} />
    </label>
  );
  const select = <K extends "template" | "lang" | "currency" | "vat">(label: string, key: K, options: [string, string][]) => (
    <label className="adm-ov-field">
      <span className="adm-ov-muted">{label}</span>
      <select value={form[key]} onChange={(event) => set({ [key]: event.target.value } as Partial<OfferData>)}>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
  const blocked = listed.blocked.includes(form.template);

  return (
    <div className="adm-ov-grid">
      {problem && <p className="adm-ov-alert adm-ov-full" role="alert">{problem}</p>}
      {note && <p className="adm-ov-card adm-ov-full" role="status">{note}</p>}
      <form className="adm-ov-card adm-ov-narrow" onSubmit={submit}>
        <h2>{draft.id ? copy.edit(form.club) : copy.newOffer}</h2>
        {select(copy.template, "template", (Object.keys(copy.templates) as Template[]).map((id) => [id, copy.templates[id]]))}
        {blocked && <p className="adm-ov-muted">{copy.notYet}</p>}
        {select(copy.offerLang, "lang", LANGS.map((id) => [id, id.toUpperCase()]))}
        {text(copy.club, "club")}
        {text(copy.contact, "contact", "text", false, 60)}
        {text(copy.email, "email", "email", true, 254)}
        {number(copy.price, "price", 1)}
        {select(copy.currency, "currency", ["PLN", "EUR", "USD"].map((id) => [id, id]))}
        {select(copy.vat, "vat", [["br", copy.vats.br], ["ne", copy.vats.ne]])}
        {text(copy.from, "from", "date")}
        {text(copy.until, "until", "date")}
        {form.template === "klub" && number(copy.teams, "teams", 0)}
        {form.template !== "team" && number(copy.coaches, "coaches", 0)}
        <label className="adm-ov-field">
          <span className="adm-ov-muted">{copy.intro}</span>
          <textarea required rows={5} maxLength={420} value={form.intro} onChange={(event) => set({ intro: event.target.value })} />
        </label>
        <fieldset>
          <legend className="adm-ov-muted">{copy.points}</legend>
          {listed.templates[form.template].points[form.lang].map((name, index) => (
            <label className="adm-so-check" key={name}>
              <input
                type="checkbox"
                checked={form.points[index]}
                onChange={(event) => set({ points: form.points.map((value, i) => (i === index ? event.target.checked : value)) })}
              />
              {name}
            </label>
          ))}
        </fieldset>
        <div className="adm-ov-tools">
          <button type="submit" className="adm-ov-btn" disabled={busy}>{copy.preview}</button>
          <button type="button" className="adm-ov-btn" disabled={busy} onClick={() => void run(async () => { await save(); await load(); setNote(copy.saved); })}>{copy.save}</button>
          <button type="button" className="adm-ov-btn" disabled={busy || blocked || !preview} onClick={send}>{copy.send}</button>
        </div>
      </form>
      <section className="adm-ov-card adm-ov-wide">
        {preview ? (
          <>
            <iframe title={preview.file} src={preview.url} style={{ width: "100%", height: 720, border: 0 }} />
            <a href={preview.url} download={preview.file}>{copy.download}</a>
            <h3>{copy.mail}</h3>
            <p style={{ whiteSpace: "pre-wrap" }}>{preview.mail}</p>
          </>
        ) : (
          <p className="adm-ov-muted">{copy.preview}</p>
        )}
      </section>
      <section className="adm-ov-card adm-ov-full">
        <h2>{copy.list}</h2>
        {listed.offers.length === 0 && <p className="adm-ov-muted">{copy.none}</p>}
        {listed.offers.map((row) => (
          <div className="adm-ov-row" key={row.id}>
            <div>
              <strong>{row.data.club}</strong>
              <p className="adm-ov-muted">
                {[copy.templates[row.data.template], row.data.lang.toUpperCase(), row.data.email,
                  new Date(row.sent_at ?? row.created_at).toLocaleDateString(lang), copy.status[row.status]].join(" · ")}
              </p>
              {(row.status === "unknown" || row.status === "sending") && <p className="adm-ov-muted">{copy.unknownHint}</p>}
            </div>
            <div className="adm-ov-tools">
              {row.status === "draft" && (
                <>
                  <button type="button" className="adm-ov-btn" onClick={() => open(row, false)}>{copy.open}</button>
                  <button type="button" className="adm-ov-btn" disabled={busy} onClick={() => window.confirm(copy.confirmRemove) && void act({ action: "delete", id: row.id })}>{copy.remove}</button>
                </>
              )}
              {row.status === "sent" && (
                <>
                  <button type="button" className="adm-ov-btn" disabled={busy} onClick={() => void download(row)}>{copy.download}</button>
                  <button type="button" className="adm-ov-btn" onClick={() => open(row, true)}>{copy.again}</button>
                </>
              )}
              {(row.status === "unknown" || row.status === "sending") && (
                <>
                  <button type="button" className="adm-ov-btn" disabled={busy} onClick={() => void act({ action: "resolve", id: row.id, sent: true })}>{copy.wasSent}</button>
                  <button type="button" className="adm-ov-btn" disabled={busy} onClick={() => void act({ action: "resolve", id: row.id, sent: false })}>{copy.notSent}</button>
                </>
              )}
            </div>
          </div>
        ))}
      </section>
      <SignatureForm
        key={JSON.stringify(listed.signature)}
        copy={copy}
        busy={busy}
        value={listed.signature}
        onSave={(signature) => { setPreview(null); void act({ action: "signature", signature }); }}
      />
    </div>
  );
}

function SignatureForm({ copy, busy, value, onSave }: { copy: OffersCopy; busy: boolean; value: Signature; onSave: (signature: Signature) => void }) {
  const [values, setValues] = useState(value);
  const field = (label: string, current: string, change: (next: string) => void) => (
    <label className="adm-ov-field" key={label}>
      <span className="adm-ov-muted">{label}</span>
      <input required maxLength={60} value={current} onChange={(event) => change(event.target.value)} />
    </label>
  );
  return (
    <form className="adm-ov-card adm-ov-narrow" onSubmit={(event) => { event.preventDefault(); onSave(values); }}>
      <h2>{copy.signature}</h2>
      <p className="adm-ov-muted">{copy.signatureHint}</p>
      {LANGS.map((id) => field(copy.name(id.toUpperCase()), values.names[id], (next) => setValues({ ...values, names: { ...values.names, [id]: next } })))}
      {field(copy.line, values.line, (line) => setValues({ ...values, line }))}
      {field(copy.phone, values.phone, (phone) => setValues({ ...values, phone }))}
      {field(copy.signatureEmail, values.email, (email) => setValues({ ...values, email }))}
      <div><button type="submit" className="adm-ov-btn" disabled={busy}>{copy.signatureSave}</button></div>
    </form>
  );
}
