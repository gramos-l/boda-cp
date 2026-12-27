-- 15 columnas reservadas para el formulario configurable desde /admin/formulario
-- (ver src/lib/rsvpForm.ts). Cada pregunta ocupa un hueco fijo, así que añadir o
-- quitar preguntas no cambia la tabla ni rompe la exportación a Excel.
-- No borra nada: name, attending, bus, preboda, allergies y message se quedan.
alter table rsvps
  add column if not exists field_01 text,
  add column if not exists field_02 text,
  add column if not exists field_03 text,
  add column if not exists field_04 text,
  add column if not exists field_05 text,
  add column if not exists field_06 text,
  add column if not exists field_07 text,
  add column if not exists field_08 text,
  add column if not exists field_09 text,
  add column if not exists field_10 text,
  add column if not exists field_11 text,
  add column if not exists field_12 text,
  add column if not exists field_13 text,
  add column if not exists field_14 text,
  add column if not exists field_15 text;

-- Las respuestas que ya hubiera pasan a sus huecos (1 nombre, 2 asistencia,
-- 3 alergias, 5 información adicional), para verlas en el panel y en el Excel.
update rsvps
set field_01 = coalesce(field_01, name),
    field_02 = coalesce(field_02, attending),
    field_03 = coalesce(field_03, allergies),
    field_05 = coalesce(field_05, message);
