/** Cuentas públicas de demostración. Las crea prisma/seed.ts. */
export const CORREO_DEMO = 'demo@innovatech.test';
export const CORREO_ADMIN_DEMO = 'admin-demo@innovatech.test';

export const esCuentaDemo = (correo: string) => correo === CORREO_DEMO || correo === CORREO_ADMIN_DEMO;

// ---------- Ocultar datos personales ----------
// El panel de demostración es público: quien entra ve los pedidos,
// pero nunca los datos reales de las personas que se registraron.

/** "Andres Marroquin" -> "Andres M." (también se usa en las reseñas) */
export function nombreCorto(nombre: string): string {
  const [primero = '', segundo] = nombre.trim().split(/\s+/);
  return segundo ? `${primero} ${segundo.charAt(0).toUpperCase()}.` : primero;
}

/** "andres@gmail.com" -> "a•••@•••" */
export const ocultarCorreo = (correo: string) => `${correo.charAt(0)}•••@•••`;

export const OCULTO = '••• (oculto en la demo)';
