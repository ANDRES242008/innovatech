import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../db';
import { ErrorHttp, noAutenticado } from '../lib/errores';
import { CORREO_ADMIN_DEMO } from '../lib/demo';
import { COOKIE_SESION, verificarToken } from '../lib/sesion';

/** Campos del usuario que se pueden enviar al frontend. Nunca el hash de la contraseña. */
export const CAMPOS_PUBLICOS = {
  id: true,
  nombre: true,
  correo: true,
  telefono: true,
  rol: true,
} as const;

export interface UsuarioSesion {
  id: number;
  nombre: string;
  correo: string;
  telefono: string | null;
  rol: 'CLIENTE' | 'ADMIN';
}

/** Exige sesión válida. Deja el usuario en res.locals.usuario. */
export async function autenticar(req: Request, res: Response, next: NextFunction) {
  const token: unknown = req.cookies?.[COOKIE_SESION];
  const id = typeof token === 'string' ? verificarToken(token) : null;
  if (id === null) throw noAutenticado();

  const usuario = await prisma.usuario.findUnique({ where: { id }, select: CAMPOS_PUBLICOS });
  if (!usuario) throw noAutenticado(); // la cuenta fue eliminada

  res.locals.usuario = usuario;
  next();
}

/** Exige rol de administrador. Va después de `autenticar`. */
export function soloAdmin(_req: Request, res: Response, next: NextFunction) {
  if (usuarioDe(res).rol !== 'ADMIN') throw new ErrorHttp(403, 'No tienes permiso para esto.');
  next();
}

/** La cuenta de administrador de demostración puede ver todo, pero no cambiar nada. */
export function demoSoloLectura(req: Request, res: Response, next: NextFunction) {
  if (req.method !== 'GET' && usuarioDe(res).correo === CORREO_ADMIN_DEMO) {
    throw new ErrorHttp(403, 'La cuenta de demostración es de solo lectura.');
  }
  next();
}

export function usuarioDe(res: Response): UsuarioSesion {
  return res.locals.usuario as UsuarioSesion;
}
