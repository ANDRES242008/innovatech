import { ErrorApi, api } from '../../lib/api';

const MAX_MB = 5;
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];

interface Firma {
  url: string;
  campos: Record<string, string>;
}

/** Pide permiso a nuestra API y sube el archivo directo a Cloudinary. Devuelve la dirección de la imagen. */
export async function subirImagen(archivo: File): Promise<string> {
  if (!TIPOS.includes(archivo.type)) throw new ErrorApi(400, 'Usa una imagen JPG, PNG o WebP.');
  if (archivo.size > MAX_MB * 1024 * 1024) throw new ErrorApi(400, `La imagen pesa más de ${MAX_MB} MB.`);

  const { url, campos } = await api<Firma>('/admin/imagenes/firma', { metodo: 'POST' });

  const formulario = new FormData();
  for (const [clave, valor] of Object.entries(campos)) formulario.append(clave, valor);
  formulario.append('file', archivo);

  const respuesta = await fetch(url, { method: 'POST', body: formulario }).catch(() => null);
  if (!respuesta?.ok) throw new ErrorApi(502, 'Cloudinary no aceptó la imagen. Intenta de nuevo.');
  const { secure_url } = (await respuesta.json()) as { secure_url: string };
  return secure_url;
}
