import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// Identidad de los invitados del álbum: nombre + PIN de 4 cifras.
//
// No es una cuenta con contraseña: el PIN solo sirve para que cada invitado vea
// (y pueda borrar, hasta que se liberen) sus propias fotos, también desde otro
// móvil. Las funciones de aquí no leen el entorno; reciben el secreto como
// parámetro, así se pueden probar sin configurar nada (ver tests/albumAuth).

export const GUEST_COOKIE = "album_guest";
export const GUEST_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const MAX_NAME_LENGTH = 60;

/** Intentos fallidos seguidos antes de bloquear un nombre, y durante cuánto. */
export const MAX_FAILURES = 5;
export const LOCK_MINUTES = 15;

// ── Nombres ────────────────────────────────────────────────────────────────

/** El nombre tal como se guarda y se muestra: sin espacios sobrantes. */
export function cleanName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function isValidName(name: string): boolean {
  return name.length >= 2 && name.length <= MAX_NAME_LENGTH;
}

/**
 * Clave para buscar por nombre: «María  López» y «maria lopez» son la misma
 * persona. NFD separa la tilde de la letra («á» → «a» + «´») y luego se quitan
 * las marcas.
 */
export function nameKey(name: string): string {
  return cleanName(name)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

// ── PIN ────────────────────────────────────────────────────────────────────

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

const SCRYPT_KEYLEN = 32;

function scryptAsync(pin: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(pin, salt, SCRYPT_KEYLEN, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

/**
 * Hash del PIN con scrypt y una sal aleatoria por invitado. Formato:
 * «scrypt$<sal>$<hash>» en base64. La sal hace que dos invitados con el mismo
 * PIN tengan hashes distintos.
 *
 * Ojo: con 10.000 PIN posibles, quien robara la base podría probarlos todos
 * contra un hash. scrypt lo hace lento, no imposible. Lo que protege de verdad
 * a un invitado es el límite de intentos (ver registerFailure).
 */
export async function hashPin(pin: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(pin, salt);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPin(pin: string, stored: string): Promise<boolean> {
  const [scheme, saltB64, keyB64] = stored.split("$");
  if (scheme !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const actual = await scryptAsync(pin, Buffer.from(saltB64, "base64"));
  // timingSafeEqual tarda lo mismo acierte o no, así el tiempo de respuesta no
  // da pistas sobre el hash.
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

// ── Límite de intentos ─────────────────────────────────────────────────────

export interface AttemptState {
  failures: number;
  lockedUntil: Date | null;
}

export function isLocked(state: AttemptState | null, now: Date): boolean {
  return Boolean(state?.lockedUntil && state.lockedUntil > now);
}

/** Estado tras un intento fallido: al llegar a MAX_FAILURES, bloquea y vuelve a contar desde cero. */
export function registerFailure(state: AttemptState | null, now: Date): AttemptState {
  const failures = (isLocked(state, now) ? 0 : state?.failures ?? 0) + 1;
  if (failures >= MAX_FAILURES) {
    return { failures: 0, lockedUntil: new Date(now.getTime() + LOCK_MINUTES * 60_000) };
  }
  return { failures, lockedUntil: null };
}

// ── Cookie de sesión del invitado ──────────────────────────────────────────

// El prefijo separa esta firma de la del admin aunque usen el mismo secreto:
// una cookie de invitado nunca puede valer como sesión de admin, ni al revés.
function sign(guestId: string, secret: string): string {
  return createHmac("sha256", secret).update(`album-guest:${guestId}`).digest("base64url");
}

/** Valor de la cookie: «<id del invitado>.<firma>». */
export function createGuestToken(guestId: string, secret: string): string {
  return `${guestId}.${sign(guestId, secret)}`;
}

/** Devuelve el id del invitado si la cookie es auténtica; si no, null. */
export function readGuestToken(token: string | undefined, secret: string): string | null {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const guestId = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(sign(guestId, secret));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return guestId;
}
