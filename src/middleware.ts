import { defineMiddleware } from "astro:middleware";
import { ADMIN_COOKIE, isValidSession } from "./lib/adminAuth";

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

  return next();
});
