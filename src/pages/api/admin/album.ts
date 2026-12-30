import type { APIRoute } from "astro";
import { getDb } from "../../../lib/db";
import { ALBUM_MODO_KEY, cleanModo, getAlbumConfig } from "../../../lib/albumState";
import { borrarFotoAdmin, cambiarLiberado } from "../../../lib/albumAdmin";

export const prerender = false;

const CONFIRM_WORD = "LIBERAR";

// Acciones de los novios sobre el álbum, desde /admin/album:
// - liberar: todos ven todas las fotos y ya no se sube nada. Hay que escribir LIBERAR.
// - cerrar: deshace la liberación (para pruebas; el día de la boda no debería usarse).
// - borrar: borra una foto de cualquier invitado.
// - modo: interruptor de apertura (auto = abre el día de la boda; abierto; cerrado).
//   Se guarda en site_content y no necesita que PocketBase esté encendido.
// La ruta está protegida por el login del panel (middleware) y Astro rechaza
// envíos de formulario desde otros orígenes.
export const POST: APIRoute = async ({ request, redirect, locals }) => {
  const form = await request.formData();
  const accion = String(form.get("accion") ?? "");

  if (accion === "modo") {
    const sql = getDb();
    if (!sql) return redirect("/admin/album?error=servidor");
    const modo = cleanModo(String(form.get("valor") ?? ""));
    await sql`
      insert into site_content (key, value, updated_at) values (${ALBUM_MODO_KEY}, ${modo}, now())
      on conflict (key) do update set value = excluded.value, updated_at = now()`;
    return redirect(`/admin/album?ok=modo-${modo}`);
  }

  const { pocketbaseUrl } = await getAlbumConfig(locals, { ignorarCierre: true });
  if (!pocketbaseUrl) return redirect("/admin/album?error=sinservidor");

  try {
    if (accion === "liberar") {
      if (String(form.get("confirm") ?? "").trim().toUpperCase() !== CONFIRM_WORD) return redirect("/admin/album?error=confirm");
      await cambiarLiberado(pocketbaseUrl, true);
      return redirect("/admin/album?ok=liberado");
    }
    if (accion === "cerrar") {
      await cambiarLiberado(pocketbaseUrl, false);
      return redirect("/admin/album?ok=cerrado");
    }
    if (accion === "borrar") {
      await borrarFotoAdmin(pocketbaseUrl, String(form.get("id") ?? ""));
      return redirect("/admin/album?ok=borrada");
    }
  } catch (error) {
    console.error("admin álbum:", error);
    return redirect("/admin/album?error=servidor");
  }
  return redirect("/admin/album");
};
