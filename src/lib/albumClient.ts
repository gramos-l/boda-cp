// Cliente del álbum para el navegador: habla directamente con PocketBase (el
// Mac de casa, a través del túnel). Sin dependencias: fetch, XMLHttpRequest y
// canvas.
//
// Los permisos NO se deciden aquí: las reglas de PocketBase los comprueban en
// el servidor. Este archivo solo hace las peticiones y prepara las fotos.

export interface Invitado {
  id: string;
  nombre: string;
}

export interface Sesion {
  token: string;
  invitado: Invitado;
}

export interface Foto {
  id: string;
  propietario: string;
  autor: string;
  original: string;
  vista: string;
  miniatura: string;
  nombre_archivo: string;
  created: string;
}

/** Error con el mensaje de PocketBase, listo para enseñárselo al invitado. */
export class AlbumError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "AlbumError";
  }
}

/** Tamaño máximo del original: el mismo que la colección «fotos» de PocketBase. */
export const MAX_ORIGINAL_BYTES = 50 * 1024 * 1024;

/**
 * Mensaje para el invitado. Solo las rutas propias del álbum (/api/album/...)
 * responden en español; los errores estándar de PocketBase vienen en inglés, así
 * que se traducen por su código.
 */
export function mensajeDeError(status: number, mensajePocketbase: string | undefined, esRutaPropia: boolean): string {
  if (esRutaPropia && mensajePocketbase) return mensajePocketbase;
  if (status === 401 || status === 403) return "Tu sesión ha caducado. Vuelve a entrar con tu nombre y tu PIN.";
  if (status === 404) return "No se ha encontrado. Puede que ya no exista.";
  if (status === 413) return "La foto es demasiado grande.";
  if (status === 429) return "Demasiadas peticiones seguidas. Espera un momento e inténtalo de nuevo.";
  return "Algo ha fallado. Inténtalo de nuevo.";
}

async function request<T>(url: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", token);
  if (init.body && typeof init.body === "string") headers.set("Content-Type", "application/json");
  let response: Response;
  try {
    response = await fetch(url, { ...init, headers });
  } catch {
    throw new AlbumError(0, "No hay conexión con el álbum. Comprueba tu conexión e inténtalo de nuevo.");
  }
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  if (!response.ok) throw new AlbumError(response.status, mensajeDeError(response.status, body?.message, url.includes("/api/album/")));
  return body as T;
}

interface AuthResponse {
  token: string;
  record: { id: string; nombre: string };
}

const toSesion = (r: AuthResponse): Sesion => ({ token: r.token, invitado: { id: r.record.id, nombre: r.record.nombre } });

export function registrarse(pb: string, nombre: string, pin: string): Promise<Sesion> {
  return request<AuthResponse>(`${pb}/api/album/registro`, { method: "POST", body: JSON.stringify({ nombre, pin }) }).then(toSesion);
}

export function entrar(pb: string, nombre: string, pin: string): Promise<Sesion> {
  return request<AuthResponse>(`${pb}/api/album/entrar`, { method: "POST", body: JSON.stringify({ nombre, pin }) }).then(toSesion);
}

/** Renueva la sesión guardada; si ya no vale (caducada, invitado borrado), lanza AlbumError 401. */
export function renovar(pb: string, token: string): Promise<Sesion> {
  return request<AuthResponse>(`${pb}/api/collections/invitados/auth-refresh`, { method: "POST" }, token).then(toSesion);
}

export async function estaLiberado(pb: string): Promise<boolean> {
  const r = await request<{ items: Array<{ liberado: boolean }> }>(`${pb}/api/collections/ajustes/records?perPage=1`);
  return r.items[0]?.liberado === true;
}

/**
 * Fotos que este invitado puede ver: antes de liberar, solo las suyas (lo
 * filtra la regla de PocketBase, no esta función); después, todas.
 */
export async function listarFotos(pb: string, token: string, soloDe?: string): Promise<Foto[]> {
  const params = new URLSearchParams({ sort: "-created", perPage: "500", skipTotal: "1" });
  if (soloDe) params.set("filter", `propietario = "${soloDe.replace(/[^a-z0-9]/gi, "")}"`);
  const r = await request<{ items: Foto[] }>(`${pb}/api/collections/fotos/records?${params}`, {}, token);
  return r.items;
}

export function borrarFoto(pb: string, token: string, id: string): Promise<null> {
  return request<null>(`${pb}/api/collections/fotos/records/${encodeURIComponent(id)}`, { method: "DELETE" }, token);
}

/**
 * Token de archivo: los tres archivos de cada foto son «protegidos», y para
 * descargarlos hace falta este token (dura unos minutos) además de cumplir la
 * regla de vista.
 */
export async function tokenDeArchivos(pb: string, token: string): Promise<string> {
  return (await request<{ token: string }>(`${pb}/api/files/token`, { method: "POST" }, token)).token;
}

export function urlArchivo(pb: string, foto: Foto, campo: "original" | "vista" | "miniatura", fileToken: string): string {
  const params = new URLSearchParams({ token: fileToken });
  if (campo === "original") params.set("download", "1");
  return `${pb}/api/files/fotos/${foto.id}/${encodeURIComponent(foto[campo])}?${params}`;
}

// ── Preparar las fotos en el móvil ─────────────────────────────────────────

/** Medidas para que el lado largo no pase de maxSide, sin agrandar nunca. */
export function medidas(ancho: number, alto: number, maxSide: number): { ancho: number; alto: number } {
  const escala = Math.min(1, maxSide / Math.max(ancho, alto));
  return { ancho: Math.max(1, Math.round(ancho * escala)), alto: Math.max(1, Math.round(alto * escala)) };
}

type Dibujable = { width: number; height: number; source: CanvasImageSource; cerrar: () => void };

/**
 * Abre la foto para dibujarla. createImageBitmap respeta la orientación EXIF;
 * si falla (algunos navegadores con HEIC), se prueba con un <img>, que en
 * Safari sí abre HEIC.
 */
async function abrirImagen(archivo: Blob): Promise<Dibujable> {
  try {
    const bitmap = await createImageBitmap(archivo, { imageOrientation: "from-image" });
    return { width: bitmap.width, height: bitmap.height, source: bitmap, cerrar: () => bitmap.close() };
  } catch {
    const url = URL.createObjectURL(archivo);
    try {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      await img.decode();
      return { width: img.naturalWidth, height: img.naturalHeight, source: img, cerrar: () => URL.revokeObjectURL(url) };
    } catch {
      URL.revokeObjectURL(url);
      throw new AlbumError(0, "No se ha podido abrir esta foto en el navegador.");
    }
  }
}

function aJpeg(imagen: Dibujable, maxSide: number, calidad: number): Promise<Blob> {
  const { ancho, alto } = medidas(imagen.width, imagen.height, maxSide);
  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new AlbumError(0, "Este navegador no puede preparar la foto.");
  ctx.drawImage(imagen.source, 0, 0, ancho, alto);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new AlbumError(0, "No se ha podido preparar la foto."))), "image/jpeg", calidad),
  );
}

/**
 * Las dos copias pequeñas que guarda PocketBase junto al original: «vista» para
 * verla en grande y «miniatura» para la cuadrícula. Se hacen aquí porque
 * PocketBase no genera miniaturas de HEIC (las fotos de iPhone).
 */
export async function prepararCopias(archivo: File): Promise<{ vista: Blob; miniatura: Blob }> {
  const imagen = await abrirImagen(archivo);
  try {
    const vista = await aJpeg(imagen, 1600, 0.82);
    const miniatura = await aJpeg(imagen, 480, 0.75);
    return { vista, miniatura };
  } finally {
    imagen.cerrar();
  }
}

/**
 * Sube una foto con sus copias. Con XMLHttpRequest y no fetch porque fetch aún
 * no informa del progreso de una subida, y con fotos de varios MB por datos
 * móviles hace falta una barra de progreso.
 */
export function subirFoto(
  pb: string,
  sesion: Sesion,
  archivo: File,
  copias: { vista: Blob; miniatura: Blob },
  alProgresar: (fraccion: number) => void,
): Promise<Foto> {
  const form = new FormData();
  form.set("propietario", sesion.invitado.id);
  form.set("nombre_archivo", archivo.name.slice(0, 255));
  form.set("original", archivo, archivo.name);
  form.set("vista", copias.vista, "vista.jpg");
  form.set("miniatura", copias.miniatura, "miniatura.jpg");

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${pb}/api/collections/fotos/records`);
    xhr.setRequestHeader("Authorization", sesion.token);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) alProgresar(event.loaded / event.total);
    };
    xhr.onload = () => {
      let body: Foto | null = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        // sin JSON
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(body as Foto);
      // 400 al subir: tipo o tamaño no válidos, o el álbum se acaba de liberar.
      else reject(new AlbumError(xhr.status, xhr.status === 400 ? "No se ha podido subir esta foto." : mensajeDeError(xhr.status, undefined, false)));
    };
    xhr.onerror = () => reject(new AlbumError(0, "Se ha cortado la conexión. Inténtalo de nuevo."));
    xhr.send(form);
  });
}
