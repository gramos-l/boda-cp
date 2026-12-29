import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlbumError,
  MAX_ORIGINAL_BYTES,
  borrarFoto,
  entrar,
  estaLiberado,
  listarFotos,
  prepararCopias,
  registrarse,
  renovar,
  subirFoto,
  tokenDeArchivos,
  urlArchivo,
  type Foto,
  type Sesion,
} from "../lib/albumClient";

// Álbum de fotos de los invitados. Habla directamente con PocketBase (ver
// lib/albumClient.ts); los permisos los decide PocketBase en el servidor, así
// que aquí solo se muestra u oculta lo que el invitado puede usar.

interface Props {
  pocketbaseUrl: string;
  /** Estado al cargar la página; se vuelve a consultar al entrar. */
  liberadoInicial: boolean;
}

const SESION_KEY = "album:sesion";

function leerSesion(): Sesion | null {
  try {
    const raw = localStorage.getItem(SESION_KEY);
    return raw ? (JSON.parse(raw) as Sesion) : null;
  } catch {
    return null;
  }
}

function guardarSesion(sesion: Sesion | null) {
  if (sesion) localStorage.setItem(SESION_KEY, JSON.stringify(sesion));
  else localStorage.removeItem(SESION_KEY);
}

const mensaje = (error: unknown) => (error instanceof AlbumError ? error.message : "Algo ha fallado. Inténtalo de nuevo.");

export default function AlbumApp({ pocketbaseUrl: pb, liberadoInicial }: Props) {
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [comprobando, setComprobando] = useState(true);
  const [liberado, setLiberado] = useState(liberadoInicial);

  // Al abrir la página: si hay una sesión guardada, se renueva (y se descarta si
  // ya no vale), y se vuelve a mirar si el álbum está liberado.
  useEffect(() => {
    const guardada = leerSesion();
    estaLiberado(pb).then(setLiberado).catch(() => {});
    if (!guardada) {
      setComprobando(false);
      return;
    }
    renovar(pb, guardada.token)
      .then((nueva) => {
        guardarSesion(nueva);
        setSesion(nueva);
      })
      .catch((error) => {
        if (error instanceof AlbumError && (error.status === 401 || error.status === 404)) guardarSesion(null);
        else setSesion(guardada); // sin conexión ahora mismo: se sigue con la guardada
      })
      .finally(() => setComprobando(false));
  }, [pb]);

  const alEntrar = (nueva: Sesion) => {
    guardarSesion(nueva);
    setSesion(nueva);
  };

  const salir = () => {
    guardarSesion(null);
    setSesion(null);
  };

  if (comprobando) return <p className="text-center text-ink-soft py-16">Cargando el álbum…</p>;
  if (!sesion) return <Entrada pb={pb} alEntrar={alEntrar} liberado={liberado} />;

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <p className="text-ink">
          Hola, <strong className="font-display italic text-xl">{sesion.invitado.nombre}</strong>
        </p>
        <button type="button" onClick={salir} className="text-xs tracking-wider uppercase text-ink-soft hover:text-accent">
          No soy yo · Salir
        </button>
      </div>
      <Galeria pb={pb} sesion={sesion} liberado={liberado} alLiberarse={() => setLiberado(true)} alCaducar={salir} />
    </div>
  );
}

// ── Entrar o registrarse ───────────────────────────────────────────────────

function Entrada({ pb, alEntrar, liberado }: { pb: string; alEntrar: (s: Sesion) => void; liberado: boolean }) {
  const [modo, setModo] = useState<"nuevo" | "volver">("nuevo");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const datos = new FormData(event.currentTarget);
    const nombre = String(datos.get("nombre") ?? "");
    const pin = String(datos.get("pin") ?? "");
    if (!/^\d{4}$/.test(pin)) {
      setError("El PIN tiene que ser de 4 cifras.");
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      alEntrar(modo === "nuevo" ? await registrarse(pb, nombre, pin) : await entrar(pb, nombre, pin));
    } catch (e) {
      setError(mensaje(e));
    } finally {
      setEnviando(false);
    }
  }

  const campo = "w-full border border-line bg-surface px-4 py-3 text-ink focus:border-accent focus:outline-none";

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-8 grid grid-cols-2 border border-line text-xs tracking-wider uppercase" role="tablist">
        {(["nuevo", "volver"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={modo === m}
            onClick={() => {
              setModo(m);
              setError(null);
            }}
            className={`py-3 transition-colors ${modo === m ? "bg-accent text-surface" : "text-ink-soft hover:text-accent"}`}
          >
            {m === "nuevo" ? "Es mi primera vez" : "Ya he entrado antes"}
          </button>
        ))}
      </div>

      <form onSubmit={enviar} className="flex flex-col gap-6 text-left">
        <label className="flex flex-col gap-2">
          <span className="text-xs tracking-wider uppercase text-ink-soft">Tu nombre</span>
          <input name="nombre" required minLength={2} maxLength={60} autoComplete="name" className={campo} placeholder="Nombre y apellido" />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-xs tracking-wider uppercase text-ink-soft">{modo === "nuevo" ? "Elige un PIN de 4 cifras" : "Tu PIN"}</span>
          <input
            name="pin"
            required
            inputMode="numeric"
            pattern="\d{4}"
            maxLength={4}
            autoComplete="off"
            className={`${campo} tracking-[0.6em]`}
            placeholder="····"
          />
          {modo === "nuevo" && <span className="text-xs text-ink-soft">Apúntalo: lo necesitarás para ver tus fotos desde otro móvil.</span>}
        </label>

        {error && (
          <p className="border border-accent px-4 py-3 text-sm text-accent" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={enviando} className="button-outline self-center disabled:opacity-50">
          {enviando ? "Un momento…" : modo === "nuevo" ? "Entrar al álbum" : "Volver a entrar"}
        </button>
      </form>

      {liberado && <p className="mt-8 text-center text-sm text-ink-soft">El álbum ya está liberado: entra para ver las fotos de todos.</p>}
    </div>
  );
}

// ── Subir y ver fotos ──────────────────────────────────────────────────────

interface Subida {
  nombre: string;
  progreso: number;
  error?: string;
}

function Galeria({
  pb,
  sesion,
  liberado,
  alLiberarse,
  alCaducar,
}: {
  pb: string;
  sesion: Sesion;
  liberado: boolean;
  alLiberarse: () => void;
  alCaducar: () => void;
}) {
  const [fotos, setFotos] = useState<Foto[] | null>(null);
  const [fileToken, setFileToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [subidas, setSubidas] = useState<Subida[]>([]);
  const [soloMias, setSoloMias] = useState(false);
  const [abierta, setAbierta] = useState<Foto | null>(null);
  const galeria = useRef<HTMLInputElement>(null);
  const camara = useRef<HTMLInputElement>(null);

  const tratarError = useCallback(
    (e: unknown) => {
      if (e instanceof AlbumError && e.status === 401) alCaducar();
      else setError(mensaje(e));
    },
    [alCaducar],
  );

  const cargar = useCallback(async () => {
    try {
      const [lista, token] = await Promise.all([
        listarFotos(pb, sesion.token, liberado && soloMias ? sesion.invitado.id : undefined),
        tokenDeArchivos(pb, sesion.token),
      ]);
      setFotos(lista);
      setFileToken(token);
    } catch (e) {
      tratarError(e);
    }
  }, [pb, sesion, liberado, soloMias, tratarError]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // El token de archivos dura unos minutos: si una miniatura tarda en cargarse
  // (carga diferida al bajar), se pide uno nuevo y se reintenta. Como mucho uno
  // cada 30 s: si una imagen falla por otro motivo, cambiar el token recargaría
  // todas, volverían a fallar y entraría en bucle.
  const ultimaRenovacion = useRef(0);
  const renovarToken = useCallback(async () => {
    if (Date.now() - ultimaRenovacion.current < 30_000) return;
    ultimaRenovacion.current = Date.now();
    try {
      setFileToken(await tokenDeArchivos(pb, sesion.token));
    } catch (e) {
      tratarError(e);
    }
  }, [pb, sesion, tratarError]);

  async function subir(archivos: FileList | null) {
    if (!archivos?.length) return;
    const lista = Array.from(archivos);
    setError(null);
    setSubidas(lista.map((a) => ({ nombre: a.name, progreso: 0 })));

    // De una en una: en el móvil, por datos, varias a la vez se estorban.
    for (let i = 0; i < lista.length; i++) {
      const archivo = lista[i];
      const actualizar = (cambio: Partial<Subida>) =>
        setSubidas((prev) => prev.map((s, j) => (j === i ? { ...s, ...cambio } : s)));
      try {
        if (archivo.size > MAX_ORIGINAL_BYTES) throw new AlbumError(0, "Pesa más de 50 MB.");
        const copias = await prepararCopias(archivo);
        const foto = await subirFoto(pb, sesion, archivo, copias, (p) => actualizar({ progreso: p }));
        actualizar({ progreso: 1 });
        setFotos((prev) => (prev ? [foto, ...prev] : [foto]));
      } catch (e) {
        actualizar({ error: mensaje(e) });
        if (e instanceof AlbumError && e.status === 400 && (await estaLiberado(pb).catch(() => false))) {
          alLiberarse();
          setError("Los novios acaban de liberar el álbum: ya no se pueden subir más fotos.");
          break;
        }
      }
    }
    if (galeria.current) galeria.current.value = "";
    if (camara.current) camara.current.value = "";
    setTimeout(() => setSubidas((prev) => prev.filter((s) => s.error)), 2500);
  }

  async function borrar(foto: Foto) {
    if (!window.confirm("¿Borrar esta foto? No se puede deshacer.")) return;
    try {
      await borrarFoto(pb, sesion.token, foto.id);
      setFotos((prev) => prev?.filter((f) => f.id !== foto.id) ?? null);
      setAbierta(null);
    } catch (e) {
      tratarError(e);
    }
  }

  const puedeBorrar = (foto: Foto) => !liberado && foto.propietario === sesion.invitado.id;

  return (
    <>
      {liberado ? (
        <div className="text-center">
          <p className="section-eyebrow">Álbum liberado</p>
          <p className="mx-auto max-w-[32rem] text-ink-soft">Ya podéis ver las fotos de todos. Gracias por compartirlas.</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-5 text-center">
          <p className="mx-auto max-w-[32rem] text-ink-soft">
            Sube las fotos que hagas. Hasta que liberemos el álbum, solo las ves tú; puedes borrarlas mientras tanto.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <button type="button" onClick={() => galeria.current?.click()} className="button-outline">
              Subir desde la galería
            </button>
            <button type="button" onClick={() => camara.current?.click()} className="button-outline">
              Hacer una foto
            </button>
          </div>
          <input ref={galeria} type="file" accept="image/*" multiple hidden onChange={(e) => subir(e.target.files)} />
          <input ref={camara} type="file" accept="image/*" capture="environment" hidden onChange={(e) => subir(e.target.files)} />
        </div>
      )}

      {subidas.length > 0 && (
        <ul className="flex flex-col gap-2" aria-live="polite">
          {subidas.map((s, i) => (
            <li key={i} className="border border-line bg-surface px-4 py-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="truncate text-ink">{s.nombre}</span>
                <span className={s.error ? "text-accent" : "text-ink-soft"}>
                  {s.error ?? (s.progreso >= 1 ? "Subida" : `${Math.round(s.progreso * 100)} %`)}
                </span>
              </div>
              {!s.error && (
                <div className="mt-2 h-1 bg-line">
                  <div className="h-1 bg-accent transition-all" style={{ width: `${Math.round(s.progreso * 100)}%` }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className="border border-accent px-4 py-3 text-sm text-accent text-center" role="alert">
          {error}
        </p>
      )}

      <section>
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display italic text-2xl text-ink">{liberado && !soloMias ? "Todas las fotos" : "Tus fotos"}</h2>
          {liberado && (
            <button type="button" onClick={() => setSoloMias((v) => !v)} className="text-xs tracking-wider uppercase text-ink-soft hover:text-accent">
              {soloMias ? "Ver todas" : "Ver solo las mías"}
            </button>
          )}
        </div>

        {fotos === null || !fileToken ? (
          <p className="text-ink-soft">Cargando fotos…</p>
        ) : fotos.length === 0 ? (
          <p className="text-ink-soft">{liberado ? "Todavía no hay fotos." : "Aún no has subido ninguna foto."}</p>
        ) : (
          <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
            {fotos.map((foto) => (
              <li key={foto.id}>
                <button type="button" onClick={() => setAbierta(foto)} className="block w-full" aria-label={`Ver foto de ${foto.autor}`}>
                  <img
                    src={urlArchivo(pb, foto, "miniatura", fileToken)}
                    alt={`Foto de ${foto.autor}`}
                    loading="lazy"
                    className="aspect-square w-full object-cover bg-line"
                    onError={renovarToken}
                  />
                </button>
                {liberado && <p className="mt-1 truncate text-[0.7rem] text-ink-soft">{foto.autor}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {abierta && fileToken && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-ink/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Foto de ${abierta.autor}`}
          onClick={() => setAbierta(null)}
        >
          <img src={urlArchivo(pb, abierta, "vista", fileToken)} alt={`Foto de ${abierta.autor}`} className="max-h-[78vh] max-w-full object-contain" onError={renovarToken} />
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs tracking-wider uppercase text-surface" onClick={(e) => e.stopPropagation()}>
            <span className="normal-case tracking-normal text-sm">{abierta.autor}</span>
            <a href={urlArchivo(pb, abierta, "original", fileToken)} className="underline underline-offset-4">
              Descargar original
            </a>
            {puedeBorrar(abierta) && (
              <button type="button" onClick={() => borrar(abierta)} className="underline underline-offset-4">
                Borrar
              </button>
            )}
            <button type="button" onClick={() => setAbierta(null)} className="underline underline-offset-4">
              Cerrar
            </button>
          </div>
        </div>
      )}
    </>
  );
}
