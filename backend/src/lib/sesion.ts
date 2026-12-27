import type { CookieOptions } from 'express';
import jwt from 'jsonwebtoken';
import { config, enProduccion } from '../config';

export const COOKIE_SESION = 'sesion';
const DURACION_DIAS = 7;

/**
 * La sesión viaja en una cookie httpOnly: JavaScript no puede leerla,
 * así que un script malicioso (XSS) no puede robarla.
 */
export const opcionesCookie: CookieOptions = {
  httpOnly: true,
  secure: enProduccion, // solo por HTTPS en producción
  sameSite: 'lax', // no se envía en peticiones POST hechas desde otros sitios (CSRF)
  path: '/',
  maxAge: DURACION_DIAS * 24 * 60 * 60 * 1000,
};

export function firmarToken(usuarioId: number): string {
  return jwt.sign({}, config.JWT_SECRET, {
    subject: String(usuarioId),
    expiresIn: `${DURACION_DIAS}d`,
    algorithm: 'HS256',
  });
}

/** Devuelve el id del usuario, o null si el token es inválido o expiró. */
export function verificarToken(token: string): number | null {
  try {
    const datos = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof datos === 'string') return null;
    const id = Number(datos.sub);
    return Number.isInteger(id) ? id : null;
  } catch {
    return null;
  }
}
