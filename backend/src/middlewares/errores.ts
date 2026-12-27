import type { NextFunction, Request, Response } from 'express';
import { ErrorHttp } from '../lib/errores';

export function rutaNoEncontrada(req: Request, _res: Response, next: NextFunction) {
  next(new ErrorHttp(404, `No existe ${req.method} ${req.path}`));
}

/**
 * Manejador central: todo error de cualquier ruta termina aquí.
 * Express lo reconoce como manejador de errores porque tiene 4 parámetros.
 */
export function manejarErrores(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ErrorHttp) {
    res.status(error.estado).json({ mensaje: error.message, detalles: error.detalles });
    return;
  }

  // JSON mal formado en el cuerpo de la petición
  if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
    res.status(400).json({ mensaje: 'El cuerpo de la petición no es JSON válido.' });
    return;
  }

  // Error inesperado: se registra completo en el servidor, pero al cliente
  // solo se le da un mensaje genérico (no revelar detalles internos).
  console.error(error);
  res.status(500).json({ mensaje: 'Error interno del servidor.' });
}
