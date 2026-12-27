/**
 * Carga inicial de datos: categorías, productos y las cuentas de demostración.
 * Se puede ejecutar varias veces: usa upsert, no duplica ni pisa productos editados.
 *
 *   npm run db:seed
 */
import { readFileSync } from 'node:fs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { CORREO_ADMIN_DEMO, CORREO_DEMO } from '../src/lib/demo';
import { hashear } from '../src/lib/password';
import { calcularDescuento, textoDeBusqueda } from '../src/lib/texto';

try {
  process.loadEnvFile();
} catch {
  // variables ya definidas en el sistema
}

interface ProductoJson {
  id: number;
  nombre: string;
  marca: string | null;
  categoria: string;
  precio: number;
  precioOriginal: number | null;
  imagen: string;
  imagenes: Record<string, string>;
  especificaciones: Record<string, string>;
}

interface CatalogoJson {
  categorias: { id: string; nombre: string }[];
  productos: ProductoJson[];
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const ruta = new URL('./datos/productos.json', import.meta.url);
  const catalogo = JSON.parse(readFileSync(ruta, 'utf-8')) as CatalogoJson;
  const nombreCategoria = new Map(catalogo.categorias.map((c) => [c.id, c.nombre]));

  for (const [orden, categoria] of catalogo.categorias.entries()) {
    const datos = { nombre: categoria.nombre, orden };
    await prisma.categoria.upsert({
      where: { id: categoria.id },
      create: { id: categoria.id, ...datos },
      update: datos,
    });
  }

  // update: {} -> si el producto ya existe no se toca: respeta lo editado en el panel
  for (const p of catalogo.productos) {
    const datos = {
      nombre: p.nombre,
      marca: p.marca,
      categoriaId: p.categoria,
      precio: p.precio,
      precioOriginal: p.precioOriginal,
      descuento: calcularDescuento(p.precio, p.precioOriginal),
      imagen: p.imagen,
      imagenes: p.imagenes,
      especificaciones: p.especificaciones,
      busqueda: textoDeBusqueda(p.nombre, p.marca, nombreCategoria.get(p.categoria) ?? ''),
    };
    await prisma.producto.upsert({ where: { id: p.id }, create: { id: p.id, ...datos }, update: {} });
  }

  // Los ids se insertaron a mano: hay que avanzar el contador automático
  await prisma.$executeRaw`
    SELECT setval(pg_get_serial_sequence('productos', 'id'), (SELECT MAX(id) FROM productos))
  `;

  // Cuentas de demostración (credenciales públicas a propósito).
  // La de administrador es de solo lectura: ver middlewares/autenticar.ts
  const passwordHash = await hashear('Demo1234');
  await prisma.usuario.upsert({
    where: { correo: CORREO_DEMO },
    create: { correo: CORREO_DEMO, nombre: 'Usuario Demo', passwordHash },
    update: {},
  });
  await prisma.usuario.upsert({
    where: { correo: CORREO_ADMIN_DEMO },
    create: { correo: CORREO_ADMIN_DEMO, nombre: 'Admin Demo', passwordHash, rol: 'ADMIN' },
    update: {},
  });

  const [categorias, productos] = await Promise.all([prisma.categoria.count(), prisma.producto.count()]);
  console.log(`Listo: ${categorias} categorías, ${productos} productos, cuentas ${CORREO_DEMO} y ${CORREO_ADMIN_DEMO}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
