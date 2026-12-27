import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { config } from './config';
import { prisma } from './db';
import { documentoOpenApi } from './docs/openapi';
import { manejarErrores, rutaNoEncontrada } from './middlewares/errores';
import { rutasAdmin } from './rutas/admin';
import { rutasAuth } from './rutas/auth';
import { rutasCarrito } from './rutas/carrito';
import { rutasCategorias } from './rutas/categorias';
import { rutasEnvios } from './rutas/envios';
import { rutasPedidos } from './rutas/pedidos';
import { rutasPerfil } from './rutas/perfil';
import { rutasProductos } from './rutas/productos';
import { rutasResenas } from './rutas/resenas';
import { webhookStripe } from './rutas/webhook';

export const app = express();

// El hosting pone un proxy delante: sin esto Express no sabe que la conexión es HTTPS
app.set('trust proxy', 1);
app.disable('x-powered-by');

// ---------- Middlewares globales (se ejecutan en orden, en cada petición) ----------
app.use(cors({ origin: config.ORIGEN_FRONTEND, credentials: true }));

// El webhook va ANTES de express.json(): la firma de Stripe se calcula sobre
// los bytes exactos del cuerpo, así que hay que recibirlo sin convertir.
app.post('/api/stripe/webhook', express.raw({ type: 'application/json', limit: '1mb' }), webhookStripe);

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// Registro simple de peticiones: método, ruta, código y duración
app.use((req, res, next) => {
  const inicio = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - inicio}ms`);
  });
  next();
});

// ---------- Rutas ----------
app.get('/api/salud', async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`; // comprueba que la base de datos responde
  res.json({ estado: 'ok' });
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(documentoOpenApi));
app.use('/api/categorias', rutasCategorias);
app.use('/api/productos/:productoId/resenas', rutasResenas);
app.use('/api/productos', rutasProductos);
app.use('/api/auth', rutasAuth);
app.use('/api/perfil', rutasPerfil);
app.use('/api/carrito', rutasCarrito);
app.use('/api/envios', rutasEnvios);
app.use('/api/pedidos', rutasPedidos);
app.use('/api/admin', rutasAdmin);

// ---------- Errores (siempre al final) ----------
app.use(rutaNoEncontrada);
app.use(manejarErrores);
