import { defineMiddleware } from "astro:middleware";
import { ADMIN_COOKIE, isValidSession } from "./lib/adminAuth";
import { oldPathToAnchor } from "./data/sections";

// Las páginas por sección (/nosotros, /preboda, ...) se fusionaron en una sola
// página larga ("/" y "/en"). Cualquier enlace antiguo ya compartido debe seguir
// funcionando, así que lo mandamos con un redirect permanente a su ancla.
function legacySectionRedirect(pathname: string): string | null {
  const isEn = pathname === "/en" || pathname.startsWith("/en/");
  const withoutLocale = isEn ? pathname.replace(/^\/en/, "") || "/" : pathname;
  const slug = withoutLocale.replace(/^\/+|\/+$/g, "");
  const anchor = oldPathToAnchor[slug];
  if (!anchor) return null;
  return isEn ? `/en#${anchor}` : `/#${anchor}`;
}

export const onRequest = defineMiddleware((context, next) => {
  const { pathname } = context.url;

  const isProtectedPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const isProtectedApi = pathname.startsWith("/api/admin/");
  const isPublicException = pathname === "/admin/login" || pathname === "/api/admin/login";

  if ((isProtectedPage || isProtectedApi) && !isPublicException) {
    const session = context.cookies.get(ADMIN_COOKIE)?.value;
    if (!isValidSession(session)) {
      if (isProtectedApi) {
        return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 });
      }
      return context.redirect("/admin/login");
    }
  }

  if (!isProtectedPage && !isProtectedApi) {
    const redirectTarget = legacySectionRedirect(pathname);
    if (redirectTarget) {
      return context.redirect(redirectTarget, 301);
    }
  }

  return next();
});
