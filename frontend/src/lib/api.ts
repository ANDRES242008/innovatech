/** Error devuelto por la API: código HTTP, mensaje y, si aplica, un mensaje por campo. */
export class ErrorApi extends Error {
  estado: number;
  detalles: Record<string, string>;

  constructor(estado: number, mensaje: string, detalles: Record<string, string> = {}) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.estado = estado;
    this.detalles = detalles;
  }
}

interface Opciones {
  metodo?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  cuerpo?: unknown;
}

/**
 * Única puerta de salida hacia el backend. Todas las peticiones pasan por aquí:
 * misma base (/api), mismo formato (JSON) y mismo manejo de errores.
 */
export async function api<T>(ruta: string, { metodo = 'GET', cuerpo }: Opciones = {}): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      headers: cuerpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      credentials: 'same-origin', // envía la cookie de sesión
    });
  } catch {
    throw new ErrorApi(0, 'No se pudo conectar con el servidor. Revisa tu conexión.');
  }

  if (respuesta.status === 204) return undefined as T;

  // Si el servidor está caído, el proxy puede responder HTML en vez de JSON
  const datos: unknown = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const error = datos as { mensaje?: string; detalles?: Record<string, string> } | null;
    throw new ErrorApi(
      respuesta.status,
      error?.mensaje ?? 'El servidor no respondió correctamente.',
      error?.detalles,
    );
  }

  return datos as T;
}

const ESPERA_REINTENTO_MS = 4000;

/** true si el fallo es del servidor o de la red (no un error del usuario). */
function esFalloTemporal(error: unknown): boolean {
  return error instanceof ErrorApi && (error.estado === 0 || error.estado >= 502);
}

/**
 * Repite una petición de lectura cuando el servidor no responde.
 * El backend gratuito se duerme sin visitas y tarda cerca de un minuto en
 * despertar; mientras tanto el proxy devuelve 502/504.
 * Solo para peticiones GET: repetir un POST podría duplicar la acción.
 */
export async function conReintentos<T>(peticion: () => Promise<T>, intentos = 5): Promise<T> {
  for (let intento = 1; ; intento++) {
    try {
      return await peticion();
    } catch (error) {
      if (intento >= intentos || !esFalloTemporal(error)) throw error;
      await new Promise((resolver) => setTimeout(resolver, ESPERA_REINTENTO_MS));
    }
  }
}

/** Texto para mostrar al usuario a partir de cualquier error. */
export function mensajeDe(error: unknown): string {
  return error instanceof ErrorApi ? error.message : 'Ocurrió un error inesperado.';
}
