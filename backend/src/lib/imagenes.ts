import { createHash } from 'node:crypto';
import { z } from 'zod';
import { config } from '../config';

const LOCAL = /^\/images\/[\w-][\w./-]*$/;
const CLOUDINARY = config.CLOUDINARY_CLOUD_NAME
  ? new RegExp(`^https://res\\.cloudinary\\.com/${config.CLOUDINARY_CLOUD_NAME}/image/upload/[\\w./,-]+$`)
  : null;

/** Solo imágenes propias: las del proyecto (/images/...) o las de nuestra cuenta de Cloudinary. */
export const esquemaImagen = z
  .string()
  .max(300)
  .refine((ruta) => !ruta.includes('..') && (LOCAL.test(ruta) || CLOUDINARY?.test(ruta)), {
    message: 'Ruta de imagen no válida.',
  });

export const cloudinaryActivo = Boolean(
  config.CLOUDINARY_CLOUD_NAME && config.CLOUDINARY_API_KEY && config.CLOUDINARY_API_SECRET,
);

/**
 * Firma una subida a Cloudinary. El archivo va directo del navegador a
 * Cloudinary, sin pasar por nuestra API; la firma demuestra que la subida
 * está autorizada, y el secreto nunca sale del servidor.
 */
export function firmarSubida() {
  const parametros: Record<string, string> = {
    allowed_formats: 'jpg,png,webp',
    folder: 'innovatech',
    timestamp: String(Math.floor(Date.now() / 1000)),
    transformation: 'c_limit,h_1200,w_1200',
  };

  // Regla de Cloudinary: parámetros en orden alfabético, unidos con &, más el secreto
  const texto = Object.keys(parametros)
    .sort()
    .map((clave) => `${clave}=${parametros[clave]}`)
    .join('&');
  const firma = createHash('sha1').update(texto + config.CLOUDINARY_API_SECRET).digest('hex');

  return {
    url: `https://api.cloudinary.com/v1_1/${config.CLOUDINARY_CLOUD_NAME}/image/upload`,
    campos: { ...parametros, api_key: config.CLOUDINARY_API_KEY!, signature: firma },
  };
}
