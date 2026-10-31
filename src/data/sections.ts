// Única fuente de verdad para el orden de las secciones de la página única.
// La usan Navegacion.astro (menú + resaltado de sección activa) y middleware.ts
// (redirección de las rutas antiguas /nosotros, /preboda, etc. a su ancla).

export type NavLabelKey =
  | "home"
  | "nosotros"
  | "preboda"
  | "ceremonia"
  | "recepcion"
  | "alojamiento"
  | "listaBodas"
  | "confirmar";

export interface SectionDef {
  /** id del <section> y ancla de navegación, ej. "nosotros" -> "#nosotros" */
  id: string;
  /** clave dentro de t.nav para la etiqueta del menú */
  navLabelKey: NavLabelKey;
  /** ruta antigua (sin barra inicial) que esta sección sustituye, para los redirects */
  oldPath: string | null;
  /** si aparece como enlace en el menú de navegación */
  inMenu: boolean;
}

export const sections: SectionDef[] = [
  { id: "inicio", navLabelKey: "home", oldPath: null, inMenu: false },
  { id: "nosotros", navLabelKey: "nosotros", oldPath: "nosotros", inMenu: true },
  { id: "preboda", navLabelKey: "preboda", oldPath: "preboda", inMenu: true },
  { id: "ceremonia", navLabelKey: "ceremonia", oldPath: "ceremonia", inMenu: true },
  { id: "recepcion", navLabelKey: "recepcion", oldPath: "recepcion", inMenu: true },
  { id: "alojamiento", navLabelKey: "alojamiento", oldPath: "alojamiento", inMenu: true },
  { id: "lista-bodas", navLabelKey: "listaBodas", oldPath: "lista-bodas", inMenu: true },
  { id: "confirmar", navLabelKey: "confirmar", oldPath: "confirmar", inMenu: true },
];

/** Mapa "ruta-antigua" -> "id-de-ancla", para los redirects del middleware. */
export const oldPathToAnchor: Record<string, string> = Object.fromEntries(
  sections.filter((s) => s.oldPath).map((s) => [s.oldPath as string, s.id]),
);
