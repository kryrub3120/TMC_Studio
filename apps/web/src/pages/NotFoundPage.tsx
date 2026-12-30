import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "@tmc/ui";

export function NotFoundPage() {
  const { t } = useTranslation();
  const title = t("pageNotFound.title");

  // The prerendered 404 file has an English title; the page itself follows the language.
  useEffect(() => {
    document.title = `${title} | TMC Studio`;
  }, [title]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg p-4 text-text">
      <section className="w-full max-w-md text-center">
        <p className="text-sm font-semibold text-accent">404</p>
        <h1 className="mt-2 text-3xl font-bold">{title}</h1>
        <p className="mt-3 text-muted">{t("pageNotFound.description")}</p>
        <Link
          to="/board"
          className="mt-6 inline-flex rounded-md bg-accent px-4 py-2.5 font-semibold text-bg hover:bg-accent-hover"
        >
          {t("pageNotFound.cta")}
        </Link>
      </section>
    </main>
  );
}
