import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { esCuentaDemo } from '../lib/demo';
import { DEPARTAMENTOS } from '../lib/envio';
import { ErrorHttp } from '../lib/errores';
import { hashear, verificar } from '../lib/password';
import { esquemaId, leer } from '../lib/validacion';
import { CAMPOS_PUBLICOS, autenticar, usuarioDe } from '../middlewares/autenticar';
import { esquemaPassword } from './auth';

export const rutasPerfil = Router();
rutasPerfil.use(autenticar); // todas las rutas de este archivo exigen sesión

const MAX_DIRECCIONES = 5;

export const esquemaTelefono = z
  .string()
  .trim()
  .regex(/^[267]\d{3}-?\d{4}$/, 'Usa el formato 7123-4567.');

const esquemaPerfil = z.object({
  nombre: z.string().trim().min(2, 'Escribe tu nombre.').max(80),
  telefono: esquemaTelefono.nullable(),
});

const esquemaCambioPassword = z.object({
  actual: z.string().min(1, 'Escribe tu contraseña actual.').max(72),
  nueva: esquemaPassword,
});

const esquemaDireccion = z.object({
  etiqueta: z.string().trim().min(1, 'Escribe un nombre para la dirección.').max(30).default('Casa'),
  departamento: z.enum(DEPARTAMENTOS, 'Elige un departamento.'),
  direccion: z.string().trim().min(10, 'Escribe una dirección más completa.').max(200),
  referencias: z.string().trim().max(200).nullish(),
  predeterminada: z.boolean().default(false),
});

// PATCH /api/perfil — nombre y teléfono
rutasPerfil.patch('/', async (req, res) => {
  const datos = leer(esquemaPerfil, req.body);
  const usuario = await prisma.usuario.update({
    where: { id: usuarioDe(res).id },
    data: datos,
    select: CAMPOS_PUBLICOS,
  });
  res.json(usuario);
});

// PUT /api/perfil/password
rutasPerfil.put('/password', async (req, res) => {
  const datos = leer(esquemaCambioPassword, req.body);
  const { id, correo } = usuarioDe(res);
  // Las cuentas de demostración son públicas: nadie puede cambiarles la contraseña
  if (esCuentaDemo(correo)) {
    throw new ErrorHttp(403, 'La cuenta de demostración no puede cambiar su contraseña.');
  }

  const usuario = await prisma.usuario.findUniqueOrThrow({ where: { id } });
  if (!(await verificar(datos.actual, usuario.passwordHash))) {
    throw new ErrorHttp(400, 'La contraseña actual no es correcta.', {
      actual: 'La contraseña actual no es correcta.',
    });
  }

  await prisma.usuario.update({ where: { id }, data: { passwordHash: await hashear(datos.nueva) } });
  res.status(204).end();
});

// GET /api/perfil/direcciones
rutasPerfil.get('/direcciones', async (_req, res) => {
  const direcciones = await prisma.direccion.findMany({
    where: { usuarioId: usuarioDe(res).id },
    orderBy: [{ predeterminada: 'desc' }, { id: 'asc' }],
    omit: { usuarioId: true },
  });
  res.json(direcciones);
});

// POST /api/perfil/direcciones
rutasPerfil.post('/direcciones', async (req, res) => {
  const datos = leer(esquemaDireccion, req.body);
  const usuarioId = usuarioDe(res).id;

  const cuantas = await prisma.direccion.count({ where: { usuarioId } });
  if (cuantas >= MAX_DIRECCIONES) {
    throw new ErrorHttp(400, `Puedes guardar hasta ${MAX_DIRECCIONES} direcciones.`);
  }

  // La primera dirección siempre queda como predeterminada
  const predeterminada = datos.predeterminada || cuantas === 0;

  // Transacción: o se hacen los dos cambios, o ninguno
  const direccion = await prisma.$transaction(async (tx) => {
    if (predeterminada) {
      await tx.direccion.updateMany({ where: { usuarioId }, data: { predeterminada: false } });
    }
    return tx.direccion.create({
      data: { ...datos, predeterminada, usuarioId },
      omit: { usuarioId: true },
    });
  });

  res.status(201).json(direccion);
});

// PUT /api/perfil/direcciones/:id
rutasPerfil.put('/direcciones/:id', async (req, res) => {
  const { id } = leer(esquemaId, req.params);
  const datos = leer(esquemaDireccion, req.body);
  const usuarioId = usuarioDe(res).id;

  // Se busca por id Y por usuario: nadie puede editar la dirección de otra persona
  const existente = await prisma.direccion.findFirst({ where: { id, usuarioId } });
  if (!existente) throw new ErrorHttp(404, 'La dirección no existe.');

  const direccion = await prisma.$transaction(async (tx) => {
    if (datos.predeterminada) {
      await tx.direccion.updateMany({ where: { usuarioId }, data: { predeterminada: false } });
    }
    return tx.direccion.update({
      where: { id },
      // No se puede quitar la marca de predeterminada: siempre debe haber una
      data: { ...datos, predeterminada: datos.predeterminada || existente.predeterminada },
      omit: { usuarioId: true },
    });
  });

  res.json(direccion);
});

// DELETE /api/perfil/direcciones/:id
rutasPerfil.delete('/direcciones/:id', async (req, res) => {
  const { id } = leer(esquemaId, req.params);
  const usuarioId = usuarioDe(res).id;

  const existente = await prisma.direccion.findFirst({ where: { id, usuarioId } });
  if (!existente) throw new ErrorHttp(404, 'La dirección no existe.');

  await prisma.$transaction(async (tx) => {
    await tx.direccion.delete({ where: { id } });
    // Si se borró la predeterminada, la más antigua que quede ocupa su lugar
    if (existente.predeterminada) {
      const siguiente = await tx.direccion.findFirst({ where: { usuarioId }, orderBy: { id: 'asc' } });
      if (siguiente) {
        await tx.direccion.update({ where: { id: siguiente.id }, data: { predeterminada: true } });
      }
    }
  });

  res.status(204).end();
});
