import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import type { Lang } from "./types";
import {
  createCloudClient,
  createCloudSession,
  isCloudError,
  isSessionExpired,
  requestEmailOtp,
  resolveCloudConfig,
  sessionExpiresAtMs,
  type CloudErrorCode,
  type CloudSession,
} from "./cloud";
import "./cloud.css";

export interface CloudGateProps {
  lang: Lang;
  children: (session: CloudSession) => ReactNode;
}

interface CloudCopy {
  gateLabel: string;
  appLabel: string;
  blocked: Record<
    "disabled" | "missing-config" | "insecure",
    { title: string; body: string }
  >;
  checking: { title: string; body: string };
  login: {
    title: string;
    body: string;
    emailLabel: string;
    emailPlaceholder: string;
    submit: string;
    sending: string;
    existingOnly: string;
    sentTitle: string;
    sentBody: string;
    errors: {
      invalidInput: string;
      rateLimited: string;
      network: string;
      unavailable: string;
      insecure: string;
      generic: string;
    };
  };
  denied: { title: string; body: string; signOut: string };
  expired: { title: string; body: string; action: string };
  error: { title: string; body: string; retry: string };
  account: { owner: string; member: string; signOut: string };
}

const CLOUD_COPY: Record<Lang, CloudCopy> = {
  pl: {
    gateLabel: "Dostęp do chmury TMC Admin",
    appLabel: "TMC Admin",
    blocked: {
      disabled: {
        title: "Chmura TMC Admin jest wyłączona",
        body: "Dostęp do chmury wymaga jawnego włączenia konfiguracją VITE_ADMIN_CLOUD=true. Bez tego szkice pozostają wyłącznie lokalnie.",
      },
      "missing-config": {
        title: "Brakuje konfiguracji chmury",
        body: "Nie podano adresu Supabase lub klucza publicznego. Chmura pozostaje zablokowana, a szkice zostają lokalnie.",
      },
      insecure: {
        title: "Chmura wymaga HTTPS",
        body: "Połączenie z chmurą jest zablokowane bez bezpiecznego adresu HTTPS. Otwórz panel przez HTTPS.",
      },
    },
    checking: {
      title: "Sprawdzanie dostępu…",
      body: "Łączymy się z chmurą TMC Admin.",
    },
    login: {
      title: "Zaloguj się na konto TMC",
      body: "Użyj adresu e-mail swojego istniejącego konta TMC. Wyślemy jednorazowy link do logowania — panel nie zakłada nowych kont.",
      emailLabel: "Adres e-mail",
      emailPlaceholder: "konto@example.com",
      submit: "Wyślij link",
      sending: "Wysyłanie…",
      existingOnly:
        "Logowanie działa tylko dla istniejących kont TMC. Nowe konta nie są tworzone.",
      sentTitle: "Sprawdź skrzynkę",
      sentBody:
        "Na podany adres wysłaliśmy jednorazowy link logowania. Otwórz go w tej przeglądarce, aby wrócić do TMC Admin.",
      errors: {
        invalidInput: "Wpisz poprawny adres e-mail.",
        rateLimited: "Zbyt wiele prób. Odczekaj chwilę i spróbuj ponownie.",
        network: "Brak połączenia z chmurą. Sprawdź sieć i spróbuj ponownie.",
        unavailable: "Nie udało się wysłać linku. Spróbuj ponownie później.",
        insecure: "Chmura wymaga bezpiecznego połączenia HTTPS.",
        generic: "Nie udało się zalogować. Spróbuj ponownie.",
      },
    },
    denied: {
      title: "Brak dostępu do TMC Admin",
      body: "To konto nie ma uprawnień do chmury TMC Admin. Zaloguj się na konto właściciela albo poproś o nadanie dostępu.",
      signOut: "Wyloguj się",
    },
    expired: {
      title: "Sesja wygasła",
      body: "Sesja logowania wygasła. Zaloguj się ponownie, aby dalej pracować na szkicach w chmurze.",
      action: "Zaloguj ponownie",
    },
    error: {
      title: "Chmura jest niedostępna",
      body: "Nie udało się połączyć z chmurą TMC Admin. Sprawdź połączenie i spróbuj ponownie.",
      retry: "Ponów",
    },
    account: {
      owner: "Właściciel",
      member: "Redakcja",
      signOut: "Wyloguj",
    },
  },
  en: {
    gateLabel: "TMC Admin cloud access",
    appLabel: "TMC Admin",
    blocked: {
      disabled: {
        title: "TMC Admin cloud is turned off",
        body: "Cloud access requires explicitly enabling VITE_ADMIN_CLOUD=true. Without it drafts stay local only.",
      },
      "missing-config": {
        title: "Cloud configuration is incomplete",
        body: "The Supabase URL or public key is missing. Cloud stays blocked and drafts remain local.",
      },
      insecure: {
        title: "Cloud requires HTTPS",
        body: "Cloud access is blocked without a secure HTTPS address. Open the panel over HTTPS.",
      },
    },
    checking: {
      title: "Checking access…",
      body: "Connecting to the TMC Admin cloud.",
    },
    login: {
      title: "Sign in with your TMC account",
      body: "Use the email address of your existing TMC account. We will send a one-time sign-in link — this panel does not create new accounts.",
      emailLabel: "Email address",
      emailPlaceholder: "account@example.com",
      submit: "Send link",
      sending: "Sending…",
      existingOnly:
        "Sign-in works only for existing TMC accounts. New accounts are not created.",
      sentTitle: "Check your inbox",
      sentBody:
        "We sent a one-time sign-in link to that address. Open it in this browser to return to TMC Admin.",
      errors: {
        invalidInput: "Enter a valid email address.",
        rateLimited: "Too many attempts. Wait a moment and try again.",
        network: "Cannot reach the cloud. Check your connection and try again.",
        unavailable: "Could not send the link. Try again later.",
        insecure: "Cloud access requires a secure HTTPS connection.",
        generic: "Could not sign in. Try again.",
      },
    },
    denied: {
      title: "No access to TMC Admin",
      body: "This account has no TMC Admin cloud permissions. Sign in with the owner account or ask for access.",
      signOut: "Sign out",
    },
    expired: {
      title: "Session expired",
      body: "Your sign-in session has expired. Sign in again to keep working on cloud drafts.",
      action: "Sign in again",
    },
    error: {
      title: "Cloud is unavailable",
      body: "Could not connect to the TMC Admin cloud. Check your connection and try again.",
      retry: "Retry",
    },
    account: {
      owner: "Owner",
      member: "Editorial",
      signOut: "Sign out",
    },
  },
  es: {
    gateLabel: "Acceso a la nube de TMC Admin",
    appLabel: "TMC Admin",
    blocked: {
      disabled: {
        title: "La nube de TMC Admin está desactivada",
        body: "El acceso a la nube requiere activar explícitamente VITE_ADMIN_CLOUD=true. Sin ello los borradores quedan solo en local.",
      },
      "missing-config": {
        title: "Falta la configuración de la nube",
        body: "Faltan la URL de Supabase o la clave pública. La nube queda bloqueada y los borradores siguen en local.",
      },
      insecure: {
        title: "La nube requiere HTTPS",
        body: "El acceso a la nube está bloqueado sin una dirección segura HTTPS. Abre el panel mediante HTTPS.",
      },
    },
    checking: {
      title: "Comprobando acceso…",
      body: "Conectando con la nube de TMC Admin.",
    },
    login: {
      title: "Inicia sesión con tu cuenta TMC",
      body: "Usa el correo de tu cuenta TMC existente. Enviaremos un enlace de inicio de sesión de un solo uso; el panel no crea cuentas nuevas.",
      emailLabel: "Correo electrónico",
      emailPlaceholder: "cuenta@example.com",
      submit: "Enviar enlace",
      sending: "Enviando…",
      existingOnly:
        "El inicio de sesión solo funciona con cuentas TMC existentes. No se crean cuentas nuevas.",
      sentTitle: "Revisa tu bandeja",
      sentBody:
        "Enviamos un enlace de inicio de sesión de un solo uso a esa dirección. Ábrelo en este navegador para volver a TMC Admin.",
      errors: {
        invalidInput: "Introduce un correo electrónico válido.",
        rateLimited:
          "Demasiados intentos. Espera un momento e inténtalo de nuevo.",
        network:
          "No se puede conectar con la nube. Revisa tu conexión e inténtalo de nuevo.",
        unavailable: "No se pudo enviar el enlace. Inténtalo más tarde.",
        insecure: "El acceso a la nube requiere una conexión segura HTTPS.",
        generic: "No se pudo iniciar sesión. Inténtalo de nuevo.",
      },
    },
    denied: {
      title: "Sin acceso a TMC Admin",
      body: "Esta cuenta no tiene permisos en la nube de TMC Admin. Inicia sesión con la cuenta del propietario o solicita acceso.",
      signOut: "Cerrar sesión",
    },
    expired: {
      title: "Sesión caducada",
      body: "Tu sesión ha caducado. Vuelve a iniciar sesión para seguir trabajando en los borradores de la nube.",
      action: "Iniciar sesión de nuevo",
    },
    error: {
      title: "La nube no está disponible",
      body: "No se pudo conectar con la nube de TMC Admin. Revisa la conexión e inténtalo de nuevo.",
      retry: "Reintentar",
    },
    account: {
      owner: "Propietario",
      member: "Redacción",
      signOut: "Cerrar sesión",
    },
  },
};

type Phase =
  "checking" | "blocked" | "login" | "denied" | "expired" | "error" | "ready";
type LoginNotice = "idle" | "sending" | "sent" | "error";

function errorCode(error: unknown): CloudErrorCode {
  return isCloudError(error) ? error.code : "unavailable";
}

function loginErrorMessage(
  copy: CloudCopy,
  code: CloudErrorCode | null,
): string {
  switch (code) {
    case "invalid-input":
      return copy.login.errors.invalidInput;
    case "rate-limited":
      return copy.login.errors.rateLimited;
    case "network":
      return copy.login.errors.network;
    case "unavailable":
      return copy.login.errors.unavailable;
    case "insecure":
      return copy.login.errors.insecure;
    default:
      return copy.login.errors.generic;
  }
}

export function CloudGate({ lang, children }: CloudGateProps) {
  const copy = CLOUD_COPY[lang];
  const config = useMemo(() => resolveCloudConfig(), []);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<Phase>(() =>
    config.ok ? "checking" : "blocked",
  );
  const [failure, setFailure] = useState<CloudErrorCode | null>(null);
  const [session, setSession] = useState<CloudSession | null>(null);
  const [client, setClient] = useState<SupabaseClient | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState<LoginNotice>("idle");
  const [noticeCode, setNoticeCode] = useState<CloudErrorCode | null>(null);
  const clientRef = useRef<SupabaseClient | null>(null);
  const sessionRef = useRef<CloudSession | null>(null);
  const expiredRef = useRef(false);

  useEffect(() => {
    if (!config.ok) {
      setPhase("blocked");
      return;
    }
    const instance = (clientRef.current ??= createCloudClient(config));
    setClient(instance);
    let cancelled = false;
    let requestId = 0;
    let lastKey: string | null = null;
    let initialReceived = false;

    const open = (authSession: Session | null) => {
      if (cancelled) return;
      if (!authSession) {
        lastKey = null;
        requestId += 1;
        sessionRef.current = null;
        setSession(null);
        setExpiresAt(null);
        setFailure(null);
        setPhase(expiredRef.current ? "expired" : "login");
        return;
      }
      const key = `${authSession.user?.id ?? ""}:${authSession.expires_at ?? ""}`;
      if (key === lastKey) return;
      lastKey = key;
      const seq = ++requestId;
      setExpiresAt(sessionExpiresAtMs(authSession));
      if (isSessionExpired(authSession)) {
        expiredRef.current = true;
        void instance.auth.signOut({ scope: "local" }).catch(() => undefined);
        sessionRef.current = null;
        setSession(null);
        setPhase("expired");
        return;
      }
      expiredRef.current = false;
      if (sessionRef.current?.userId !== authSession.user.id) {
        sessionRef.current = null;
        setSession(null);
        setPhase("checking");
      }
      void createCloudSession(instance, authSession)
        .then((next) => {
          if (cancelled || seq !== requestId) return;
          // A refresh with unchanged access must not tear down the draft queue.
          const prior = sessionRef.current;
          if (
            prior &&
            prior.userId === next.userId &&
            prior.email === next.email &&
            prior.owner === next.owner &&
            prior.kinds.join() === next.kinds.join()
          )
            return;
          sessionRef.current = next;
          setSession(next);
          setFailure(null);
          setPhase("ready");
        })
        .catch((error: unknown) => {
          if (cancelled || seq !== requestId) return;
          const code = errorCode(error);
          sessionRef.current = null;
          setSession(null);
          if (code === "no-access") {
            setFailure(code);
            setPhase("denied");
          } else if (code === "session-expired") {
            setPhase("expired");
          } else if (code === "unauthenticated") {
            setPhase("login");
          } else {
            setFailure(code);
            setPhase("error");
          }
        });
    };

    const {
      data: { subscription },
    } = instance.auth.onAuthStateChange((event, authSession) => {
      initialReceived = true;
      if (event === "SIGNED_OUT") {
        setEmail("");
        setNotice("idle");
        queueMicrotask(() => open(null));
      } else if (authSession) {
        queueMicrotask(() => open(authSession));
      } else if (event === "INITIAL_SESSION") {
        queueMicrotask(() => open(null));
      }
    });

    void instance.auth
      .getSession()
      .then(({ data, error }) => {
        if (cancelled || initialReceived) return;
        if (error) {
          setFailure(errorCode(error));
          setPhase("error");
          return;
        }
        open(data.session);
      })
      .catch(() => {
        if (cancelled) return;
        setFailure("network");
        setPhase("error");
      });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [config, attempt]);

  useEffect(() => {
    if (phase !== "ready" || !client || expiresAt === null) return;
    let cancelled = false;
    const delay = Math.max(0, expiresAt - Date.now());
    const timer = window.setTimeout(
      () => {
        void client.auth
          .getSession()
          .then(({ data }) => {
            if (cancelled) return;
            const active = data.session;
            if (active && !isSessionExpired(active)) {
              setExpiresAt(sessionExpiresAtMs(active));
              return;
            }
            sessionRef.current = null;
            expiredRef.current = true;
            setSession(null);
            setPhase("expired");
            void client.auth.signOut({ scope: "local" }).catch(() => undefined);
          })
          .catch(() => {
            if (cancelled) return;
            sessionRef.current = null;
            expiredRef.current = true;
            setSession(null);
            setPhase("expired");
          });
      },
      Math.min(delay + 100, 2_147_000_000),
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [phase, client, expiresAt]);

  const submitEmail = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!client || notice === "sending") return;
      setNotice("sending");
      setNoticeCode(null);
      try {
        await requestEmailOtp(client, email, {
          redirectTo: config.ok ? config.redirectTo : undefined,
          lang,
        });
        setNotice("sent");
      } catch (error) {
        setNoticeCode(errorCode(error));
        setNotice("error");
      }
    },
    [client, email, notice, config, lang],
  );

  const signOut = useCallback(async () => {
    expiredRef.current = false;
    const current = sessionRef.current;
    try {
      if (current) {
        await current.signOut();
      } else if (client) {
        const { error } = await client.auth.signOut({ scope: "local" });
        if (error) throw error;
      }
    } catch {
      setPhase("error");
      return;
    }
    sessionRef.current = null;
    setSession(null);
    setExpiresAt(null);
    setFailure(null);
    setNoticeCode(null);
    setNotice("idle");
    setPhase("login");
  }, [client]);

  const retry = useCallback(() => {
    setFailure(null);
    setPhase("checking");
    setAttempt((value) => value + 1);
  }, []);

  if (!config.ok) {
    const blocked = copy.blocked[config.reason];
    return (
      <div className="adm-cloud-gate" lang={lang}>
        <section
          className="adm-cloud-card"
          role="region"
          aria-label={copy.gateLabel}
        >
          <span className="adm-cloud-eyebrow">{copy.appLabel}</span>
          <h1 className="adm-cloud-title">{blocked.title}</h1>
          <p className="adm-cloud-body">{blocked.body}</p>
        </section>
      </div>
    );
  }

  if (phase !== "ready" || !session) {
    const view: Phase = phase === "ready" ? "checking" : phase;
    return (
      <div className="adm-cloud-gate" lang={lang}>
        <section
          className="adm-cloud-card"
          role="region"
          aria-label={copy.gateLabel}
          aria-live="polite"
        >
          <span className="adm-cloud-eyebrow">{copy.appLabel}</span>
          {view === "checking" && (
            <>
              <h1 className="adm-cloud-title">{copy.checking.title}</h1>
              <p className="adm-cloud-body">{copy.checking.body}</p>
              <span className="adm-cloud-spinner" aria-hidden="true" />
            </>
          )}
          {view === "login" && (
            <form className="adm-cloud-form" onSubmit={submitEmail} noValidate>
              <h1 className="adm-cloud-title">{copy.login.title}</h1>
              <p className="adm-cloud-body">{copy.login.body}</p>
              <label className="adm-cloud-label" htmlFor="adm-cloud-email">
                {copy.login.emailLabel}
              </label>
              <input
                id="adm-cloud-email"
                className="adm-cloud-input"
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                required
                placeholder={copy.login.emailPlaceholder}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={notice === "sending"}
              />
              <button
                type="submit"
                className="adm-cloud-btn adm-cloud-btn-primary"
                disabled={notice === "sending"}
              >
                {notice === "sending" ? copy.login.sending : copy.login.submit}
              </button>
              <p className="adm-cloud-hint">{copy.login.existingOnly}</p>
              {notice === "sent" && (
                <div className="adm-cloud-note" role="status">
                  <strong>{copy.login.sentTitle}</strong>
                  <span>{copy.login.sentBody}</span>
                </div>
              )}
              {notice === "error" && (
                <p className="adm-cloud-alert" role="alert">
                  {loginErrorMessage(copy, noticeCode)}
                </p>
              )}
            </form>
          )}
          {view === "denied" && (
            <>
              <h1 className="adm-cloud-title">{copy.denied.title}</h1>
              <p className="adm-cloud-body">{copy.denied.body}</p>
              <div className="adm-cloud-actions">
                <button
                  type="button"
                  className="adm-cloud-btn"
                  onClick={() => void signOut()}
                >
                  {copy.denied.signOut}
                </button>
              </div>
            </>
          )}
          {view === "expired" && (
            <>
              <h1 className="adm-cloud-title">{copy.expired.title}</h1>
              <p className="adm-cloud-body">{copy.expired.body}</p>
              <div className="adm-cloud-actions">
                <button
                  type="button"
                  className="adm-cloud-btn adm-cloud-btn-primary"
                  onClick={() => {
                    expiredRef.current = false;
                    setNotice("idle");
                    setNoticeCode(null);
                    setPhase("login");
                  }}
                >
                  {copy.expired.action}
                </button>
              </div>
            </>
          )}
          {view === "error" && (
            <>
              <h1 className="adm-cloud-title">{copy.error.title}</h1>
              <p className="adm-cloud-body">
                {failure === "network"
                  ? copy.login.errors.network
                  : copy.error.body}
              </p>
              <div className="adm-cloud-actions">
                <button
                  type="button"
                  className="adm-cloud-btn adm-cloud-btn-primary"
                  onClick={retry}
                >
                  {copy.error.retry}
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    );
  }

  return <>{children(session)}</>;
}
