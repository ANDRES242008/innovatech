import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { ErrorHttp } from '../lib/errores';
import { hashear, verificar } from '../lib/password';
import { COOKIE_SESION, firmarToken, opcionesCookie } from '../lib/sesion';
import { leer } from '../lib/validacion';
import { CAMPOS_PUBLICOS, autenticar, usuarioDe } from '../middlewares/autenticar';

export const rutasAuth = Router();

export const esquemaPassword = z
  .string()
  .min(8, 'Mínimo 8 caracteres.')
  .max(72, 'Máximo 72 caracteres.') // límite real de bcrypt
  .regex(/[a-zA-Z]/, 'Debe incluir al menos una letra.')
  .regex(/\d/, 'Debe incluir al menos un número.');

const esquemaCorreo = z
  .email('Escribe un correo válido.')
  .max(254)
  .transform((correo) => correo.toLowerCase());

const esquemaRegistro = z.object({
  nombre: z.string().trim().min(2, 'Escribe tu nombre.').max(80),
  correo: esquemaCorreo,
  password: esquemaPassword,
});

const esquemaLogin = z.object({
  correo: esquemaCorreo,
  password: z.string().min(1, 'Escribe tu contraseña.').max(72),
});

// POST /api/auth/registro
rutasAuth.post('/registro', async (req, res) => {
  const datos = leer(esquemaRegistro, req.body);

  const correoEnUso = () =>
    new ErrorHttp(409, 'Ya existe una cuenta con ese correo.', {
      correo: 'Ya existe una cuenta con ese correo.',
    });

  const existente = await prisma.usuario.findUnique({ where: { correo: datos.correo } });
  if (existente) throw correoEnUso();

  const usuario = await prisma.usuario
    .create({
      data: {
        nombre: datos.nombre,
        correo: datos.correo,
        passwordHash: await hashear(datos.password),
      },
      select: CAMPOS_PUBLICOS,
    })
    .catch((error: unknown) => {
      // Dos registros simultáneos con el mismo correo: la base de datos
      // rechaza el segundo por la restricción UNIQUE (código P2002).
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw correoEnUso();
      }
      throw error;
    });

  res.cookie(COOKIE_SESION, firmarToken(usuario.id), opcionesCookie);
  res.status(201).json(usuario);
});

// POST /api/auth/login
rutasAuth.post('/login', async (req, res) => {
  const datos = leer(esquemaLogin, req.body);

  const usuario = await prisma.usuario.findUnique({ where: { correo: datos.correo } });
  const coincide = await verificar(datos.password, usuario?.passwordHash);

  // Mismo mensaje si falla el correo o la contraseña: no dar pistas
  if (!usuario || !coincide) throw new ErrorHttp(401, 'Correo o contraseña incorrectos.');

  res.cookie(COOKIE_SESION, firmarToken(usuario.id), opcionesCookie);
  res.json({
    id: usuario.id,
    nombre: usuario.nombre,
    correo: usuario.correo,
    telefono: usuario.telefono,
    rol: usuario.rol,
  });
});

// POST /api/auth/logout
rutasAuth.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE_SESION, { ...opcionesCookie, maxAge: undefined });
  res.status(204).end();
});

// GET /api/auth/yo — usuario de la sesión actual
rutasAuth.get('/yo', autenticar, (_req, res) => {
  res.json(usuarioDe(res));
});
