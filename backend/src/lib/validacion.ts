import { z } from 'zod';
import { ErrorHttp } from './errores';

/**
 * Valida datos que llegan de fuera (body, query, params) con un esquema de Zod.
 * Devuelve los datos ya convertidos y con tipos; si no cumplen, responde 400
 * con un mensaje por campo.
 */
export function leer<Esquema extends z.ZodType>(esquema: Esquema, datos: unknown): z.infer<Esquema> {
  const resultado = esquema.safeParse(datos);
  if (resultado.success) return resultado.data;

  const detalles: Record<string, string> = {};
  for (const problema of resultado.error.issues) {
    const campo = problema.path.join('.') || 'general';
    detalles[campo] ??= problema.message;
  }
  throw new ErrorHttp(400, 'Datos inválidos.', detalles);
}

/** Parámetro :id de la ruta. El máximo evita desbordar el INTEGER de PostgreSQL. */
export const esquemaId = z.object({ id: z.coerce.number().int().positive().max(2_000_000_000) });
