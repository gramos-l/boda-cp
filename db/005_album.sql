-- Álbum de fotos de los invitados (ver src/lib/album*.ts).
--
-- Las fotos NO se guardan aquí: van a Google Drive. Estas tablas son solo el
-- índice (quién subió qué, en qué cuenta de Drive está y con qué id), unos
-- cientos de bytes por foto.
--
-- Preparado para varias cuentas de Drive: cuando una se llena, las subidas
-- pasan a la siguiente (album_drive_accounts.position). En la primera versión
-- solo hay una.

-- Cuentas de Drive conectadas desde /admin/album. El permiso de cada una (el
-- refresh token) NO va aquí: va en la variable de entorno
-- GOOGLE_REFRESH_TOKEN_<id>, igual que el resto de secretos de la web.
create table if not exists album_drive_accounts (
  id int primary key,
  label text not null,
  -- Carpeta «Álbum boda» (una subcarpeta por invitado) y carpeta oculta «_web»
  -- (las copias pequeñas para la galería).
  root_folder_id text,
  web_folder_id text,
  -- Bytes que ha subido el álbum (incluye las subidas en curso, que reservan su
  -- tamaño al empezar, para que dos subidas a la vez no pasen del límite).
  bytes_used bigint not null default 0,
  -- Hasta cuánto puede subir el álbum a esta cuenta. Se calcula al conectarla
  -- con el espacio libre real que dice Google, menos un margen.
  bytes_limit bigint not null default 0,
  -- Se marca si Google responde storageQuotaExceeded antes de lo previsto.
  is_full boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists album_guests (
  id uuid primary key default gen_random_uuid(),
  -- Tal como lo escribió el invitado («María López»).
  name text not null,
  -- Normalizado para buscar: minúsculas, sin tildes ni espacios repetidos.
  name_key text not null,
  -- Hash scrypt del PIN de 4 cifras; el PIN nunca se guarda tal cual.
  pin_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists album_guests_name_key on album_guests (name_key);

-- Intentos fallidos de entrar, por nombre normalizado (exista o no ese
-- invitado), para que no se pueda probar PIN a PIN hasta acertar.
create table if not exists album_login_attempts (
  name_key text primary key,
  failures int not null default 0,
  locked_until timestamptz
);

-- Carpeta de cada invitado en cada cuenta de Drive. Se crea la primera vez que
-- sube algo a esa cuenta, así que un invitado puede tener carpeta en varias.
create table if not exists album_guest_folders (
  guest_id uuid not null references album_guests (id) on delete cascade,
  account_id int not null references album_drive_accounts (id),
  folder_id text not null,
  primary key (guest_id, account_id)
);

create table if not exists album_photos (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references album_guests (id),
  account_id int not null references album_drive_accounts (id),
  -- Los tres archivos de Drive: el original (carpeta del invitado) y las dos
  -- copias para la web (carpeta «_web»). Se rellenan al confirmar la subida.
  original_file_id text,
  view_file_id text,
  thumb_file_id text,
  original_name text not null,
  mime_type text not null,
  -- Lo que se reservó en la cuenta: original + vista + miniatura.
  bytes bigint not null,
  -- pending: subida abierta, aún sin confirmar. ready: visible. deleted: borrada.
  status text not null default 'pending' check (status in ('pending', 'ready', 'deleted')),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists album_photos_guest on album_photos (guest_id, created_at);
create index if not exists album_photos_status on album_photos (status, created_at);
