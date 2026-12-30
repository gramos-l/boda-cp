import type { APIRoute } from "astro";
import { getAlbumConfig } from "../../../lib/albumState";
import { fotoAdmin, tokenArchivosAdmin, urlArchivoAdmin } from "../../../lib/albumAdmin";

export const prerender = false;

// Abre la vista grande o descarga el original de una foto. Los archivos están
// protegidos y su token caduca a los pocos minutos, así que en vez de ponerlo en
// la página, cada clic pasa por aquí: pide un token nuevo y redirige a PocketBase.
// Los bytes de la foto no pasan por Vercel.
export const GET: APIRoute = async ({ url, redirect, locals }) => {
  const id = url.searchParams.get("id") ?? "";
  const campo = url.searchParams.get("campo") === "original" ? "original" : "vista";
  const { pocketbaseUrl } = await getAlbumConfig(locals, { ignorarCierre: true });
  if (!pocketbaseUrl) return new Response("El servidor del álbum no responde.", { status: 503 });
  try {
    const [foto, token] = await Promise.all([fotoAdmin(pocketbaseUrl, id), tokenArchivosAdmin(pocketbaseUrl)]);
    return redirect(urlArchivoAdmin(pocketbaseUrl, foto, campo, token), 302);
  } catch (error) {
    console.error("admin álbum archivo:", error);
    return new Response("No se ha podido abrir la foto.", { status: 404 });
  }
};
