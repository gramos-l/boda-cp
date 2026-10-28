import { defineMiddleware } from "astro:middleware";
import { ADMIN_COOKIE, isValidSession } from "./lib/adminAuth";

export const onRequest = defineMiddleware((context, next) => {
  const { pathname } = context.url;

  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isLoginRoute = pathname === "/admin/login";

  if (isAdminRoute && !isLoginRoute) {
    const session = context.cookies.get(ADMIN_COOKIE)?.value;
    if (!isValidSession(session)) {
      return context.redirect("/admin/login");
    }
  }

  return next();
});
