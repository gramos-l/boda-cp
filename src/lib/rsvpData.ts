// Lectura de las confirmaciones para el panel y la exportación a Excel.

import { getDb } from "./db";
import { SLOT_COUNT, displayAnswer, slotColumn, type FormField } from "./rsvpForm";

export interface RsvpRow {
  id: string;
  created_at: string;
  lang: string;
  name: string;
  attending: string;
  message: string | null;
  /** Respuesta de cada hueco (1–15), o null. */
  slots: Record<number, string | null>;
}

export interface RsvpColumn {
  slot: number;
  title: string;
  field?: FormField;
}

/**
 * Todas las confirmaciones, de la más reciente a la más antigua. Si la tabla
 * aún no tiene las columnas field_XX (migración 004 sin aplicar), se leen
 * name y attending como huecos 1 y 2.
 */
export async function loadRsvps(): Promise<RsvpRow[]> {
  const sql = getDb();
  if (!sql) return [];
  const rows = (await sql`select * from rsvps order by created_at desc`) as Array<Record<string, unknown>>;

  return rows.map((row) => {
    const slots: Record<number, string | null> = {};
    for (let slot = 1; slot <= SLOT_COUNT; slot++) {
      const value = row[slotColumn(slot)];
      slots[slot] = typeof value === "string" && value !== "" ? value : null;
    }
    slots[1] ??= String(row.name ?? "") || null;
    slots[2] ??= String(row.attending ?? "") || null;
    return {
      id: String(row.id),
      created_at: String(row.created_at),
      lang: String(row.lang),
      name: String(row.name ?? ""),
      attending: String(row.attending ?? ""),
      message: typeof row.message === "string" ? row.message : null,
      slots,
    };
  });
}

/**
 * Columnas a mostrar: primero las preguntas del formulario actual (en su orden
 * y con su título de Excel) y después los huecos que ya no están en el
 * formulario pero tienen respuestas guardadas, para no esconder datos.
 */
export function rsvpColumns(form: FormField[], rows: RsvpRow[]): RsvpColumn[] {
  const columns: RsvpColumn[] = form.map((field) => ({ slot: field.slot, title: field.excelTitle, field }));
  for (let slot = 1; slot <= SLOT_COUNT; slot++) {
    if (columns.some((c) => c.slot === slot)) continue;
    if (rows.some((row) => row.slots[slot])) columns.push({ slot, title: `Campo ${slot} (ya no está en el formulario)` });
  }
  return columns;
}

export const cellValue = (column: RsvpColumn, row: RsvpRow) => displayAnswer(column.field, row.slots[column.slot]);

/** Cuántas respuestas tiene cada hueco: el editor avisa antes de reutilizar uno con datos. */
export function answersPerSlot(rows: RsvpRow[]): Record<number, number> {
  const counts: Record<number, number> = {};
  for (let slot = 1; slot <= SLOT_COUNT; slot++) counts[slot] = rows.filter((row) => row.slots[slot]).length;
  return counts;
}
