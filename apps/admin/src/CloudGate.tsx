import { acceptInvitation, captureInvitation } from "./invitation";
import { TEAM_COPY } from "./teamCopy";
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
import {
  AUTH_COPY,
  MIN_PASSWORD,
  REMEMBER_MS,
  authMessage,
  listCodeDevices,
  needsCode,
  requestPasswordReset,
  setPassword,
  signInWithGoogle,
  signInWithPassword,
  signedInAtMs,
} from "./auth";
import { CodeForm, EnrollDevice } from "./SecondStep";
import { SecurityDialog } from "./SecurityDialog";
import "./cloud.css";

export interface SecurityActions {
  open: () => void;
  /** Changes when the dialog closes, so callers count again. */
  countDevices: () => Promise<number | null>;
}

export interface CloudGateProps {
  lang: Lang;
  children: (session: CloudSession, security: SecurityActions) => ReactNode;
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
      body: "Wejście tylko dla osób z dostępem. Panel nie nadaje dostępu przy rejestracji.",
      emailLabel: "Adres e-mail",
      emailPlaceholder: "konto@example.com",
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
      body: "Only people with access can enter. Signing up does not grant access.",
      emailLabel: "Email address",
      emailPlaceholder: "account@example.com",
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
      body: "Solo entran las personas con acceso. Registrarse no lo concede.",
      emailLabel: "Correo electrónico",
      emailPlaceholder: "cuenta@example.com",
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
  | "checking" | "blocked" | "login" | "denied" | "expired" | "error" | "ready"
  | "code" | "enroll" | "new-password";
type LoginView = "password" | "link" | "reset" | "sent-link" | "sent-reset";

function errorCode(error: unknown): CloudErrorCode {
  return isCloudError(error) ? error.code : "unavailable";
}

export function CloudGate({ lang, children }: CloudGateProps) {
  const copy = CLOUD_COPY[lang];
  const auth = AUTH_COPY[lang];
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
  const [password, setPasswordValue] = useState("");
  const [view, setView] = useState<LoginView>("password");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<unknown>(null);
  const [security, setSecurity] = useState(false);
  const [badInvitation, setBadInvitation] = useState(false);
  useEffect(() => captureInvitation(), []);
  const recoveryRef = useRef(false);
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
      const key = authSession.access_token;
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
      const signedInAt = signedInAtMs(authSession.access_token);
      if (signedInAt > 0 && Date.now() - signedInAt > REMEMBER_MS) {
        expiredRef.current = true;
        void instance.auth.signOut({ scope: "local" }).catch(() => undefined);
        sessionRef.current = null;
        setSession(null);
        setPhase("expired");
        return;
      }
      expiredRef.current = false;
      if (recoveryRef.current) {
        // With a code device the password can only be changed after the code.
        void needsCode(instance)
          .then((needed) => {
            if (!cancelled && seq === requestId) setPhase(needed ? "code" : "new-password");
          })
          .catch(() => {
            if (!cancelled && seq === requestId) setPhase("new-password");
          });
        return;
      }
      if (sessionRef.current?.userId !== authSession.user.id) {
        sessionRef.current = null;
        setSession(null);
        setPhase("checking");
      }
      void acceptInvitation(instance)
        .catch(() => "none" as const)
        .then((invitation) => {
          if (invitation === "invalid") setBadInvitation(true);
          return createCloudSession(instance, authSession);
        })
        .then((next) => {
          if (cancelled || seq !== requestId) return;
          // A refresh with unchanged access must not tear down the draft queue.
          const prior = sessionRef.current;
          if (
            prior &&
            prior.userId === next.userId &&
            prior.email === next.email &&
            prior.owner === next.owner &&
            prior.role === next.role &&
            prior.kinds.join() === next.kinds.join()
          ) {
            // After the code screen the check runs twice; the second must not leave a spinner.
            setPhase("ready");
            return;
          }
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
          if (code === "mfa-verify") {
            setPhase("code");
          } else if (code === "mfa-enroll") {
            setPhase("enroll");
          } else if (code === "no-access") {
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
      if (event === "PASSWORD_RECOVERY") recoveryRef.current = true;
      if (event === "SIGNED_OUT") {
        recoveryRef.current = false;
        setEmail("");
        setPasswordValue("");
        setView("password");
        setSecurity(false);
        setFormError(null);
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

  const attemptSignIn = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setFormError(null);
    try {
      await action();
    } catch (error) {
      setFormError(error);
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!client || !config.ok) return;
    void attemptSignIn(async () => {
      if (view === "password") {
        await signInWithPassword(client, email, password);
        setPasswordValue("");
      } else if (view === "link") {
        await requestEmailOtp(client, email, { redirectTo: config.redirectTo, lang });
        setView("sent-link");
      } else {
        await requestPasswordReset(client, email, config.redirectTo);
        setView("sent-reset");
      }
    });
  };

  const saveNewPassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!client) return;
    void attemptSignIn(async () => {
      await setPassword(client, password);
      recoveryRef.current = false;
      setPasswordValue("");
      retry();
    });
  };

  const showView = (next: LoginView) => {
    setFormError(null);
    setView(next);
  };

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
    setFormError(null);
    setView("password");
    setPhase("login");
  }, [client]);

  // `security` in the deps: a new function after the dialog closes makes the dashboard recount.
  const countDevices = useCallback(
    async () => {
      if (!client) return null;
      try {
        return (await listCodeDevices(client)).length;
      } catch {
        return null;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [client, security],
  );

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
    const screen: Phase = phase === "ready" ? "checking" : phase;
    return (
      <div className="adm-cloud-gate" lang={lang}>
        <section
          className="adm-cloud-card"
          role="region"
          aria-label={copy.gateLabel}
          aria-live="polite"
        >
          <span className="adm-cloud-eyebrow">{copy.appLabel}</span>
          {screen === "checking" && (
            <>
              <h1 className="adm-cloud-title">{copy.checking.title}</h1>
              <p className="adm-cloud-body">{copy.checking.body}</p>
              <span className="adm-cloud-spinner" aria-hidden="true" />
            </>
          )}
          {screen === "login" && client && (view === "sent-link" || view === "sent-reset") && (
            <div className="adm-cloud-form" role="status">
              <h1 className="adm-cloud-title">{auth.sentTitle}</h1>
              <p className="adm-cloud-body">{view === "sent-link" ? auth.sentLink : auth.sentReset}</p>
              <button type="button" className="adm-cloud-btn" onClick={() => showView("password")}>
                {auth.back}
              </button>
            </div>
          )}
          {screen === "login" && (view === "password" || view === "link" || view === "reset") && (
            <form className="adm-cloud-form" onSubmit={submit} noValidate>
              <h1 className="adm-cloud-title">
                {view === "password" ? copy.login.title : view === "link" ? auth.linkTitle : auth.resetTitle}
              </h1>
              <p className="adm-cloud-body">
                {view === "password" ? copy.login.body : view === "link" ? auth.linkBody : auth.resetBody}
              </p>
              {view === "password" && (
                <>
                  <button
                    type="button"
                    className="adm-cloud-btn"
                    disabled={busy}
                    onClick={() => {
                      if (client && config.ok)
                        void attemptSignIn(() => signInWithGoogle(client, config.redirectTo));
                    }}
                  >
                    {auth.google}
                  </button>
                  <p className="adm-cloud-or">{auth.or}</p>
                </>
              )}
              <label className="adm-cloud-label" htmlFor="adm-cloud-email">
                {copy.login.emailLabel}
              </label>
              <input
                id="adm-cloud-email"
                className="adm-cloud-input"
                type="email"
                name="email"
                autoComplete="username"
                inputMode="email"
                required
                placeholder={copy.login.emailPlaceholder}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              {view === "password" && (
                <>
                  <label className="adm-cloud-label" htmlFor="adm-cloud-password">
                    {auth.password}
                  </label>
                  <input
                    id="adm-cloud-password"
                    className="adm-cloud-input"
                    type="password"
                    name="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPasswordValue(event.target.value)}
                  />
                </>
              )}
              <button type="submit" className="adm-cloud-btn adm-cloud-btn-primary" disabled={busy}>
                {view === "password" ? auth.signIn : view === "link" ? auth.sendLink : auth.sendReset}
              </button>
              <div className="adm-cloud-links">
                {view === "password" ? (
                  <>
                    <button type="button" className="adm-cloud-link" onClick={() => showView("reset")}>
                      {auth.forgot}
                    </button>
                    <button type="button" className="adm-cloud-link" onClick={() => showView("link")}>
                      {auth.linkInstead}
                    </button>
                  </>
                ) : (
                  <button type="button" className="adm-cloud-link" onClick={() => showView("password")}>
                    {auth.back}
                  </button>
                )}
              </div>
              {formError !== null && (
                <p className="adm-cloud-alert" role="alert">
                  {authMessage(lang, formError)}
                </p>
              )}
            </form>
          )}
          {screen === "code" && client && (
            <>
              <h1 className="adm-cloud-title">{auth.codeTitle}</h1>
              <p className="adm-cloud-body">{auth.codeBody}</p>
              <CodeForm lang={lang} client={client} onDone={retry} />
              <p className="adm-cloud-hint">{auth.remembered}</p>
              <button type="button" className="adm-cloud-link" onClick={() => void signOut()}>
                {auth.back}
              </button>
            </>
          )}
          {screen === "enroll" && client && (
            <>
              <h1 className="adm-cloud-title">{auth.enrollTitle}</h1>
              <p className="adm-cloud-body">{auth.enrollBody}</p>
              <EnrollDevice lang={lang} client={client} label={auth.enrollStart} onDone={retry} />
              <button type="button" className="adm-cloud-link" onClick={() => void signOut()}>
                {auth.back}
              </button>
            </>
          )}
          {screen === "new-password" && (
            <form className="adm-cloud-form" onSubmit={saveNewPassword} noValidate>
              <h1 className="adm-cloud-title">{auth.newPasswordTitle}</h1>
              <label className="adm-cloud-label" htmlFor="adm-new-password">
                {auth.newPassword}
              </label>
              <input
                id="adm-new-password"
                className="adm-cloud-input"
                type="password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD}
                value={password}
                onChange={(event) => setPasswordValue(event.target.value)}
              />
              <p className="adm-cloud-hint">{auth.passwordRule}</p>
              <button type="submit" className="adm-cloud-btn adm-cloud-btn-primary" disabled={busy}>
                {auth.savePassword}
              </button>
              {formError !== null && (
                <p className="adm-cloud-alert" role="alert">
                  {authMessage(lang, formError)}
                </p>
              )}
            </form>
          )}
          {screen === "denied" && (
            <>
              <h1 className="adm-cloud-title">{copy.denied.title}</h1>
              <p className="adm-cloud-body">{copy.denied.body}</p>
              {badInvitation && <p className="adm-cloud-body" role="alert">{TEAM_COPY[lang].invitationInvalid}</p>}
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
          {screen === "expired" && (
            <>
              <h1 className="adm-cloud-title">{copy.expired.title}</h1>
              <p className="adm-cloud-body">{copy.expired.body}</p>
              <div className="adm-cloud-actions">
                <button
                  type="button"
                  className="adm-cloud-btn adm-cloud-btn-primary"
                  onClick={() => {
                    expiredRef.current = false;
                    setFormError(null);
                    setView("password");
                    setPhase("login");
                  }}
                >
                  {copy.expired.action}
                </button>
              </div>
            </>
          )}
          {screen === "error" && (
            <>
              <h1 className="adm-cloud-title">{copy.error.title}</h1>
              <p className="adm-cloud-body">
                {failure === "network" ? auth.errors.network : copy.error.body}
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

  return (
    <>
      {children(session, { open: () => setSecurity(true), countDevices })}
      {security && client && <SecurityDialog lang={lang} client={client} onClose={() => setSecurity(false)} />}
    </>
  );
}
