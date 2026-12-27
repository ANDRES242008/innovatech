import { defineConfig } from 'prisma/config';

// Carga backend/.env si existe (en Render las variables vienen del panel)
try {
  process.loadEnvFile();
} catch {
  // sin archivo .env: se usan las variables del sistema
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? '',
  },
});
