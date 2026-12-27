/**
 * Da el rol de administrador a una cuenta que ya existe.
 *
 *   npm run db:admin -- tu-correo@ejemplo.com
 *
 * No hay botón ni endpoint para esto a propósito: solo quien tiene acceso
 * a la base de datos puede crear administradores.
 */
import { prisma } from '../src/db';

const correo = process.argv[2]?.trim().toLowerCase();

if (!correo) {
  console.error('Uso: npm run db:admin -- correo@ejemplo.com');
  process.exitCode = 1;
} else {
  const { count } = await prisma.usuario.updateMany({ where: { correo }, data: { rol: 'ADMIN' } });
  if (count === 0) {
    console.error(`No existe una cuenta con el correo ${correo}. Regístrate primero en la tienda.`);
    process.exitCode = 1;
  } else {
    console.log(`Listo: ${correo} ahora es administrador.`);
  }
}
await prisma.$disconnect();
