import type { SupabaseClient } from "@supabase/supabase-js";
import { CloudError, isValidEmail, normalizeEmail, toCloudError } from "./cloud";
import type { Lang } from "./types";

/**
 * Sign-in methods and the code from the phone (TOTP). Who may enter the panel is
 * decided only by `admin_access()` on the server, whichever way they signed in.
 */

export const MIN_PASSWORD = 12;
/** A device asks for sign-in and code again after this long. */
export const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000;

function authError(error: unknown): CloudError {
  const code = (error as { code?: unknown } | null)?.code;
  if (code === "invalid_credentials") return new CloudError("bad-credentials");
  if (code === "mfa_verification_failed" || code === "mfa_challenge_expired")
    return new CloudError("bad-code");
  if (code === "weak_password") return new CloudError("weak-password");
  if (code === "same_password") return new CloudError("same-password");
  return toCloudError(error);
}

async function run<R extends { data: unknown; error: unknown }>(call: () => Promise<R>): Promise<R["data"]> {
  let result: R;
  try {
    result = await call();
  } catch (error) {
    throw authError(error);
  }
  if (result.error) throw authError(result.error);
  return result.data;
}

export async function signInWithGoogle(client: SupabaseClient, redirectTo?: string): Promise<void> {
  await run(() =>
    client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo, queryParams: { prompt: "select_account" } },
    }),
  );
}

export async function signInWithPassword(client: SupabaseClient, email: string, password: string): Promise<void> {
  if (!isValidEmail(normalizeEmail(email)) || !password) throw new CloudError("invalid-input");
  await run(() => client.auth.signInWithPassword({ email: normalizeEmail(email), password }));
}

/** Succeeds for unknown addresses too: Supabase does not say whether the account exists. */
export async function requestPasswordReset(client: SupabaseClient, email: string, redirectTo?: string): Promise<void> {
  if (!isValidEmail(normalizeEmail(email))) throw new CloudError("invalid-input");
  await run(() => client.auth.resetPasswordForEmail(normalizeEmail(email), { redirectTo }));
}

export async function setPassword(client: SupabaseClient, password: string): Promise<void> {
  if (password.length < MIN_PASSWORD) throw new CloudError("weak-password");
  await run(() => client.auth.updateUser({ password }));
}

export interface CodeDevice {
  id: string;
  name: string;
  addedAt: string;
}

export async function listCodeDevices(client: SupabaseClient): Promise<CodeDevice[]> {
  const data = await run(() => client.auth.mfa.listFactors());
  return (data?.totp ?? []).map((factor) => ({
    id: factor.id,
    name: factor.friendly_name ?? "",
    addedAt: factor.created_at,
  }));
}

/** True when the account has a code device and this session has not used it yet. */
export async function needsCode(client: SupabaseClient): Promise<boolean> {
  const data = await run(() => client.auth.mfa.getAuthenticatorAssuranceLevel());
  return data?.nextLevel === "aal2" && data.currentLevel !== "aal2";
}

export interface Enrollment {
  factorId: string;
  qr: string;
  secret: string;
}

export async function startEnrollment(client: SupabaseClient, name: string): Promise<Enrollment> {
  // An abandoned attempt keeps its name and would block the next one.
  const factors = await run(() => client.auth.mfa.listFactors());
  for (const factor of factors?.all ?? []) {
    if (factor.status !== "verified") await run(() => client.auth.mfa.unenroll({ factorId: factor.id }));
  }
  const data = await run(() =>
    client.auth.mfa.enroll({ factorType: "totp", friendlyName: name, issuer: "TMC Admin" }),
  );
  if (!data || !("totp" in data)) throw new CloudError("invalid-response");
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

/** Records added and removed devices. The server reads the real list itself. */
async function syncSecurityLog(client: SupabaseClient): Promise<void> {
  try {
    await client.rpc("admin_sync_security_log");
  } catch {
    /* The next change records it. */
  }
}

/** Confirms a new device, or signs in with any of the account's devices. */
export async function verifyCode(client: SupabaseClient, code: string, factorId?: string): Promise<void> {
  const digits = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(digits)) throw new CloudError("bad-code");
  const ids = factorId ? [factorId] : (await listCodeDevices(client)).map((device) => device.id);
  let failure: unknown = new CloudError("bad-code");
  // With two phones the person does not say which one they are reading from.
  for (const id of ids) {
    try {
      await run(() => client.auth.mfa.challengeAndVerify({ factorId: id, code: digits }));
      await syncSecurityLog(client);
      return;
    } catch (error) {
      failure = error;
      if ((error as CloudError).code !== "bad-code") break;
    }
  }
  throw failure;
}

export async function removeCodeDevice(client: SupabaseClient, factorId: string): Promise<void> {
  await run(() => client.auth.mfa.unenroll({ factorId }));
  await syncSecurityLog(client);
}

/** Time of the latest sign-in step of this session, from the token. 0 when unknown. */
export function signedInAtMs(accessToken: string): number {
  try {
    const part = accessToken.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/");
    const amr = (JSON.parse(atob(part)) as { amr?: { timestamp?: number }[] }).amr ?? [];
    return Math.max(0, ...amr.map((entry) => entry.timestamp ?? 0)) * 1000;
  } catch {
    return 0;
  }
}

export interface AuthCopy {
  google: string;
  or: string;
  password: string;
  signIn: string;
  forgot: string;
  linkInstead: string;
  back: string;
  linkTitle: string;
  linkBody: string;
  sendLink: string;
  resetTitle: string;
  resetBody: string;
  sendReset: string;
  sentTitle: string;
  sentLink: string;
  sentReset: string;
  newPasswordTitle: string;
  newPassword: string;
  passwordRule: string;
  savePassword: string;
  passwordSaved: string;
  codeTitle: string;
  codeBody: string;
  code: string;
  confirm: string;
  remembered: string;
  enrollTitle: string;
  enrollBody: string;
  enrollStart: string;
  scan: string;
  secret: string;
  security: string;
  turnOn: string;
  addDevice: string;
  devices: string;
  noDevices: string;
  secondHint: string;
  remove: string;
  removeSure: string;
  close: string;
  added: (date: string) => string;
  errors: Partial<Record<string, string>>;
}

export const AUTH_COPY: Record<Lang, AuthCopy> = {
  pl: {
    google: "Wejdź kontem Google",
    or: "albo hasłem",
    password: "Hasło",
    signIn: "Zaloguj",
    forgot: "Nie pamiętam hasła",
    linkInstead: "Wyślij link na e-mail",
    back: "Wróć do logowania",
    linkTitle: "Link na e-mail",
    linkBody: "Wyślemy jednorazowy link. Otwórz go w tej przeglądarce.",
    sendLink: "Wyślij link",
    resetTitle: "Ustaw nowe hasło",
    resetBody: "Wyślemy link do ustawienia hasła. Otwórz go w tej przeglądarce.",
    sendReset: "Wyślij link do hasła",
    sentTitle: "Sprawdź skrzynkę",
    sentLink: "Jeśli to konto ma dostęp do panelu, za chwilę przyjdzie jednorazowy link.",
    sentReset: "Jeśli to konto ma dostęp do panelu, za chwilę przyjdzie link do ustawienia hasła.",
    newPasswordTitle: "Ustaw nowe hasło",
    newPassword: "Nowe hasło",
    passwordRule: "Co najmniej 12 znaków. To samo hasło działa w TMC Studio.",
    savePassword: "Zapisz hasło",
    passwordSaved: "Hasło zapisane.",
    codeTitle: "Podaj kod z telefonu",
    codeBody: "Otwórz aplikację z kodami, na przykład Google Authenticator, i przepisz 6 cyfr dla TMC Admin.",
    code: "Kod, 6 cyfr",
    confirm: "Potwierdź",
    remembered: "Na tym urządzeniu zapytamy ponownie za 30 dni albo po wylogowaniu.",
    enrollTitle: "Włącz kod z telefonu",
    enrollBody: "Ten panel wymaga drugiego kroku. Potrzebujesz aplikacji z kodami, na przykład Google Authenticator.",
    enrollStart: "Pokaż kod QR",
    scan: "Zeskanuj kod aplikacją i przepisz 6 cyfr.",
    secret: "Nie możesz zeskanować? Wpisz w aplikacji:",
    security: "Bezpieczeństwo",
    turnOn: "Włącz kod z telefonu",
    addDevice: "Dodaj drugie urządzenie",
    devices: "Urządzenia z kodem",
    noDevices: "Kod z telefonu jest wyłączony. Po włączeniu panel będzie o niego pytał wszystkich.",
    secondHint: "Dodaj drugie urządzenie. Bez niego po utracie telefonu nie wejdziesz do panelu.",
    remove: "Usuń",
    removeSure: "Na pewno usunąć?",
    close: "Zamknij",
    added: (date) => `dodane ${date}`,
    errors: {
      "invalid-input": "Wpisz poprawny adres e-mail i hasło.",
      "bad-credentials": "Zły e-mail lub hasło.",
      "bad-code": "Ten kod nie pasuje. Przepisz aktualny.",
      "weak-password": "Hasło jest za słabe. Użyj co najmniej 12 znaków.",
      "same-password": "To jest dotychczasowe hasło. Wpisz inne.",
      "rate-limited": "Zbyt wiele prób. Odczekaj chwilę i spróbuj ponownie.",
      network: "Brak połączenia z chmurą. Sprawdź sieć i spróbuj ponownie.",
      "session-expired": "Sesja wygasła. Zaloguj się ponownie.",
      generic: "Nie udało się. Spróbuj ponownie.",
    },
  },
  en: {
    google: "Continue with Google",
    or: "or with a password",
    password: "Password",
    signIn: "Sign in",
    forgot: "Forgot password",
    linkInstead: "Email me a link",
    back: "Back to sign-in",
    linkTitle: "Email link",
    linkBody: "We will send a one-time link. Open it in this browser.",
    sendLink: "Send link",
    resetTitle: "Set a new password",
    resetBody: "We will send a link to set your password. Open it in this browser.",
    sendReset: "Send password link",
    sentTitle: "Check your inbox",
    sentLink: "If this account has access to the panel, a one-time link will arrive shortly.",
    sentReset: "If this account has access to the panel, a password link will arrive shortly.",
    newPasswordTitle: "Set a new password",
    newPassword: "New password",
    passwordRule: "At least 12 characters. The same password works in TMC Studio.",
    savePassword: "Save password",
    passwordSaved: "Password saved.",
    codeTitle: "Enter the code from your phone",
    codeBody: "Open your authenticator app, for example Google Authenticator, and type the 6 digits for TMC Admin.",
    code: "Code, 6 digits",
    confirm: "Confirm",
    remembered: "This device will ask again in 30 days or after sign-out.",
    enrollTitle: "Turn on the phone code",
    enrollBody: "This panel requires a second step. You need an authenticator app, for example Google Authenticator.",
    enrollStart: "Show QR code",
    scan: "Scan the code with your app and type the 6 digits.",
    secret: "Cannot scan? Enter this in the app:",
    security: "Security",
    turnOn: "Turn on the phone code",
    addDevice: "Add a second device",
    devices: "Code devices",
    noDevices: "The phone code is off. Once on, the panel asks everyone for it.",
    secondHint: "Add a second device. Without it, losing your phone locks you out.",
    remove: "Remove",
    removeSure: "Remove for sure?",
    close: "Close",
    added: (date) => `added ${date}`,
    errors: {
      "invalid-input": "Enter a valid email address and password.",
      "bad-credentials": "Wrong email or password.",
      "bad-code": "That code does not match. Type the current one.",
      "weak-password": "The password is too weak. Use at least 12 characters.",
      "same-password": "That is your current password. Choose another.",
      "rate-limited": "Too many attempts. Wait a moment and try again.",
      network: "Cannot reach the cloud. Check your connection and try again.",
      "session-expired": "Session expired. Sign in again.",
      generic: "Something went wrong. Try again.",
    },
  },
  es: {
    google: "Entrar con Google",
    or: "o con contraseña",
    password: "Contraseña",
    signIn: "Iniciar sesión",
    forgot: "He olvidado la contraseña",
    linkInstead: "Enviarme un enlace",
    back: "Volver al inicio de sesión",
    linkTitle: "Enlace por correo",
    linkBody: "Enviaremos un enlace de un solo uso. Ábrelo en este navegador.",
    sendLink: "Enviar enlace",
    resetTitle: "Crea una nueva contraseña",
    resetBody: "Enviaremos un enlace para crear la contraseña. Ábrelo en este navegador.",
    sendReset: "Enviar enlace de contraseña",
    sentTitle: "Revisa tu bandeja",
    sentLink: "Si esta cuenta tiene acceso al panel, pronto llegará un enlace de un solo uso.",
    sentReset: "Si esta cuenta tiene acceso al panel, pronto llegará un enlace para la contraseña.",
    newPasswordTitle: "Crea una nueva contraseña",
    newPassword: "Nueva contraseña",
    passwordRule: "Al menos 12 caracteres. La misma contraseña sirve en TMC Studio.",
    savePassword: "Guardar contraseña",
    passwordSaved: "Contraseña guardada.",
    codeTitle: "Introduce el código del teléfono",
    codeBody: "Abre tu aplicación de códigos, por ejemplo Google Authenticator, y escribe los 6 dígitos de TMC Admin.",
    code: "Código, 6 dígitos",
    confirm: "Confirmar",
    remembered: "Este dispositivo volverá a preguntar en 30 días o al cerrar sesión.",
    enrollTitle: "Activa el código del teléfono",
    enrollBody: "Este panel exige un segundo paso. Necesitas una aplicación de códigos, por ejemplo Google Authenticator.",
    enrollStart: "Mostrar código QR",
    scan: "Escanea el código con la aplicación y escribe los 6 dígitos.",
    secret: "¿No puedes escanear? Escribe esto en la aplicación:",
    security: "Seguridad",
    turnOn: "Activar código del teléfono",
    addDevice: "Añadir un segundo dispositivo",
    devices: "Dispositivos con código",
    noDevices: "El código del teléfono está desactivado. Al activarlo, el panel lo pedirá a todos.",
    secondHint: "Añade un segundo dispositivo. Sin él, si pierdes el teléfono no podrás entrar.",
    remove: "Quitar",
    removeSure: "¿Quitar seguro?",
    close: "Cerrar",
    added: (date) => `añadido ${date}`,
    errors: {
      "invalid-input": "Introduce un correo y una contraseña válidos.",
      "bad-credentials": "Correo o contraseña incorrectos.",
      "bad-code": "El código no coincide. Escribe el actual.",
      "weak-password": "La contraseña es débil. Usa al menos 12 caracteres.",
      "same-password": "Es tu contraseña actual. Elige otra.",
      "rate-limited": "Demasiados intentos. Espera un momento.",
      network: "No se puede conectar con la nube. Revisa tu conexión.",
      "session-expired": "La sesión ha caducado. Inicia sesión de nuevo.",
      generic: "Algo ha fallado. Inténtalo de nuevo.",
    },
  },
};

export function authMessage(lang: Lang, error: unknown): string {
  const errors = AUTH_COPY[lang].errors;
  const code = (error as CloudError | null)?.code ?? "";
  return errors[code] ?? errors.generic!;
}
