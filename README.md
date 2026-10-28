# boda-cp

Web de la boda de Carmen & José María. Astro + islas de React + Tailwind, desplegado en Vercel.

## Desarrollo

```bash
npm install
npm run dev
```

## Variables de entorno

Copia `.env.example` a `.env.local` y rellena:

- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — una vez conectada la integración de Supabase (`vercel integration add supabase`, luego `vercel env pull .env.local`).
- `ADMIN_PASSWORD` — contraseña compartida para entrar en `/admin`.
- `ADMIN_SESSION_SECRET` — secreto aleatorio para firmar la cookie de sesión del admin.

## Pendiente

- Conectar Supabase (bloqueado por el límite de proyectos gratuitos de la cuenta — ver sesión del 2026-10-28).
- Crear la tabla `rsvps` en Supabase una vez conectado.
- Construir los formularios de edición de contenido en `/admin` (textos, hoteles, lista de regalos, IBAN, imágenes).
- Traducir el contenido real cuando los novios cierren fecha, horario y lugar del convite.
- Email de aviso al recibir un RSVP (Resend).
