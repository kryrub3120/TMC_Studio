/** Statistics and SEO: reads what the nightly function copied. It never asks Google itself. */
import { useCallback, useState } from "react";
import type { CloudSession } from "./cloud";
import { useLoad } from "./Ops";
import { OVERVIEW_COPY } from "./overviewCopy";
import { connected, visitors, type Stats } from "./statsData";
import { STATS_COPY, type StatsCopy } from "./statsCopy";
import type { Lang } from "./types";

function problems(copy: StatsCopy, stats: Stats): string[] {
  const google = stats.runs.filter((run) => run.source.startsWith("gsc:"));
  const list: string[] = [];
  if (google.length && google.every((run) => run.code === "not-configured")) list.push(copy.missing.google);
  for (const run of stats.runs) {
    const name = run.source.replace("gsc:", "");
    if (run.code === "not-configured" && run.source === "ga") list.push(copy.missing.ga);
    if (run.code === "not-configured" && run.source === "stripe") list.push(copy.missing.stripe);
    if (run.code === "denied") list.push(copy.missing.denied(run.source === "ga" ? "Google Analytics" : name));
    if (run.code === "failed") list.push(copy.missing.failed(name));
  }
  return list;
}

function Terms({ lang, rows, head }: { lang: Lang; rows: Stats["queries"]; head: string }) {
  const copy = STATS_COPY[lang];
  if (!rows.length) return <p className="adm-ov-muted">{copy.none}</p>;
  return (
    <table className="adm-ov-table">
      <thead>
        <tr><th scope="col">{head}</th><th scope="col">{copy.clicks}</th><th scope="col" className="adm-ov-extra">{copy.impressions}</th><th scope="col">{copy.position}</th></tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.domain + row.term}>
            <th scope="row" style={{ overflowWrap: "anywhere" }}>{row.term}<span className="adm-ov-muted">{row.domain}</span></th>
            <td>{row.clicks}</td>
            <td className="adm-ov-extra">{row.impressions}</td>
            <td>{row.position.toLocaleString(lang)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function StatsPage({ lang, session }: { lang: Lang; session: CloudSession }) {
  const copy = STATS_COPY[lang];
  const shared = OVERVIEW_COPY[lang];
  const [days, setDays] = useState(28);
  const load = useCallback(() => session.read("admin_stats", { p_days: days }) as Promise<Stats>, [session, days]);
  const { data, error, retry } = useLoad<Stats>(load);

  const number = (value: number | null) => (value === null ? <span className="adm-ov-muted">{copy.notConnected}</span> : value.toLocaleString(lang));
  const search = data && connected(data.runs, "gsc") ? data.search : null;
  const total = (field: "clicks" | "impressions") => (search ? search.reduce((sum, row) => sum + row[field], 0) : null);
  const updated = data?.runs.map((run) => run.okAt).filter((at): at is string => at !== null).sort().at(-1);
  const top = Math.max(1, ...(data?.days.map((day) => day.clicks ?? 0) ?? []));

  return (
    <>
      <div className="adm-ov-head">
        <h1>{copy.title}</h1>
        <div className="adm-ov-seg" role="group" aria-label={shared.period}>
          {[7, 28, 90].map((value) => (
            <button key={value} type="button" aria-pressed={days === value} onClick={() => setDays(value)}>{shared.days(value)}</button>
          ))}
        </div>
      </div>
      {error && (
        <p className="adm-ov-alert" role="alert">
          {shared.failed} <button type="button" className="adm-ov-btn" onClick={retry}>{shared.retry}</button>
        </p>
      )}
      {!data && !error && <p role="status">{shared.loading}</p>}
      {data && (
        <div className="adm-ov-grid">
          {data.runs.length === 0 && <p className="adm-ov-alert adm-ov-full">{copy.never}</p>}
          {problems(copy, data).map((line) => <p className="adm-ov-alert adm-ov-full" key={line}>{line}</p>)}
          <section className="adm-ov-card adm-ov-full">
            <dl className="adm-ov-kpi">
              <div><dt>{copy.visitors}</dt><dd>{number(visitors(data))}</dd><dd className="adm-ov-note">{copy.visitorsHint}</dd></div>
              <div><dt>{copy.accounts}</dt><dd>{number(data.accounts)}</dd></div>
              <div><dt>{copy.subscriptions}</dt><dd>{number(connected(data.runs, "stripe") ? data.subscriptions ?? 0 : null)}</dd></div>
              <div><dt>{copy.clicks}</dt><dd>{number(total("clicks"))}</dd></div>
              <div><dt>{copy.impressions}</dt><dd>{number(total("impressions"))}</dd></div>
            </dl>
            {updated && <p className="adm-ov-muted">{copy.updated(new Date(updated).toLocaleString(lang))}</p>}
          </section>
          {search && data.days.length > 0 && (
            <section className="adm-ov-card adm-ov-full">
              <h2>{copy.daily}</h2>
              <div className="adm-ov-bars">
                {data.days.map((day) => {
                  const label = `${new Date(day.day).toLocaleDateString(lang)}: ${day.clicks ?? 0}`;
                  return (
                    <button key={day.day} type="button" title={label} aria-label={label}>
                      <span style={{ height: `${((day.clicks ?? 0) / top) * 100}%` }} />
                    </button>
                  );
                })}
              </div>
            </section>
          )}
          {connected(data.runs, "ga") && (
            <section className="adm-ov-card adm-ov-full">
              <h2>{copy.sites}</h2>
              <table className="adm-ov-table">
                <thead><tr><th scope="col">{copy.site}</th><th scope="col">{copy.visitors}</th><th scope="col">{copy.views}</th></tr></thead>
                <tbody>
                  {data.traffic.filter((row) => row.domain !== "all").map((row) => (
                    <tr key={row.domain}><th scope="row">{row.domain}</th><td>{row.users}</td><td>{row.views}</td></tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          {search && (
            <>
              <section className="adm-ov-card adm-ov-full">
                <h2>{copy.search}</h2>
                <table className="adm-ov-table">
                  <thead><tr><th scope="col">{copy.site}</th><th scope="col">{copy.clicks}</th><th scope="col" className="adm-ov-extra">{copy.impressions}</th><th scope="col">{copy.position}</th></tr></thead>
                  <tbody>
                    {search.map((row) => (
                      <tr key={row.domain}>
                        <th scope="row">{row.domain}</th><td>{row.clicks}</td><td className="adm-ov-extra">{row.impressions}</td>
                        <td>{row.position?.toLocaleString(lang) ?? "–"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
              <section className="adm-ov-card adm-ov-full"><h2>{copy.queries}</h2><Terms lang={lang} rows={data.queries} head={copy.phrase} /></section>
              <section className="adm-ov-card adm-ov-full"><h2>{copy.pages}</h2><Terms lang={lang} rows={data.pages} head={copy.page} /></section>
            </>
          )}
        </div>
      )}
    </>
  );
}
