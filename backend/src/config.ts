import { z } from 'zod';

// Mensajes de validación en español
z.config(z.locales.es());

// Carga backend/.env en desarrollo. En producción las variables vienen del panel del hosting.
try {
  process.loadEnvFile();
} catch {
  // no hay archivo .env
}

// En .env una variable sin rellenar llega como texto vacío: se trata como ausente
const opcional = <T extends z.ZodType>(tipo: T) =>
  z.preprocess((valor) => (valor === '' ? undefined : valor), tipo.optional());

const esquema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, 'Falta DATABASE_URL'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET debe tener al menos 32 caracteres'),
  ORIGEN_FRONTEND: z.string().default('http://localhost:5173'),

  // ---------- Servicios externos, todos opcionales ----------
  // Sin clave de Stripe, la tienda usa el pago simulado.
  // Solo se aceptan claves de prueba: este proyecto nunca debe cobrar de verdad.
  STRIPE_SECRET_KEY: opcional(
    z.string().regex(/^(sk|rk|rkcs)_test_/, 'Usa una clave de PRUEBA (sk_test_...).'),
  ),
  STRIPE_WEBHOOK_SECRET: opcional(z.string().startsWith('whsec_', 'Debe empezar con whsec_.')),
  // Servidor alternativo de Stripe, solo para pruebas automáticas
  STRIPE_API_URL: opcional(z.url()),
  RESEND_API_KEY: opcional(z.string().startsWith('re_', 'Debe empezar con re_.')),
  CORREO_REMITENTE: z.string().default('INNOVATECH <onboarding@resend.dev>'),
  CLOUDINARY_CLOUD_NAME: opcional(z.string().regex(/^[\w-]+$/)),
  CLOUDINARY_API_KEY: opcional(z.string()),
  CLOUDINARY_API_SECRET: opcional(z.string()),
});

const resultado = esquema.safeParse(process.env);

// Si falta configuración, el servidor no arranca: mejor fallar al inicio que a medias.
if (!resultado.success) {
  console.error('Configuración inválida:');
  for (const problema of resultado.error.issues) {
    console.error(`  ${problema.path.join('.')}: ${problema.message}`);
  }
  process.exit(1);
}

export const config = resultado.data;
export const enProduccion = config.NODE_ENV === 'production';

if (config.STRIPE_SECRET_KEY && !config.STRIPE_WEBHOOK_SECRET) {
  console.warn('Aviso: falta STRIPE_WEBHOOK_SECRET. Los pagos solo se confirman al volver a la tienda.');
}
