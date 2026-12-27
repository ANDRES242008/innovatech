# INNOVATECH — Backend

API REST con Node.js, Express, TypeScript, PostgreSQL y Prisma.

## Puesta en marcha

```bash
npm install
cp .env.example .env      # y completa DATABASE_URL y JWT_SECRET
npm run db:desplegar      # crea las tablas (aplica las migraciones)
npm run db:seed           # carga categorías, productos y el usuario demo
npm run dev               # http://localhost:3000
```

Documentación interactiva: http://localhost:3000/api/docs

Cuentas de demostración (contraseña `Demo1234`):

- `demo@innovatech.test`: cliente
- `admin-demo@innovatech.test`: administrador de solo lectura

Para un administrador con permisos completos, regístrate en la tienda y ejecuta `npm run db:admin -- tu-correo@ejemplo.com`.

## Servicios opcionales

| Servicio | Variables | Sin configurar |
| --- | --- | --- |
| Stripe (solo claves de prueba) | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Pago simulado |
| Resend | `RESEND_API_KEY`, `CORREO_REMITENTE` | No se envían correos |
| Cloudinary | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Solo imágenes `/images/...` |

Webhook en local: `stripe listen --all-snapshot --forward-to localhost:3000/api/stripe/webhook`

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor con recarga automática |
| `npm run typecheck` | Revisa los tipos |
| `npm run build` | Genera el cliente de Prisma y compila a `dist/` |
| `npm start` | Ejecuta la versión compilada |
| `npm run db:desplegar` | Aplica las migraciones pendientes |
| `npm run db:migrar` | Crea una migración nueva tras cambiar `schema.prisma` |
| `npm run db:seed` | Carga los datos iniciales (se puede repetir) |
| `npm run db:demo` | Crea o actualiza 40 pedidos de ejemplo y repone el stock bajo |
| `npm run db:admin -- correo` | Convierte una cuenta en administrador |
| `npm run db:studio` | Abre un visor de la base de datos |

## Estructura

```
prisma/
├── schema.prisma     # Modelo de datos
├── migrations/       # Historial de cambios de la base de datos
├── datos/            # productos.json (origen del seed)
└── seed.ts           # Carga inicial
src/
├── config.ts         # Variables de entorno validadas
├── db.ts             # Conexión (cliente de Prisma)
├── app.ts            # Middlewares y rutas
├── index.ts          # Arranque del servidor
├── lib/              # Lógica: pedidos, pagos, correo, reseñas, envío, sesión, validación
├── middlewares/      # Autenticación y manejo de errores
├── rutas/            # Un archivo por recurso
└── docs/             # Documento OpenAPI
```

## Endpoints

| Método | Ruta | Sesión | Descripción |
| --- | --- | --- | --- |
| GET | `/api/salud` | | Estado de la API y la base de datos |
| GET | `/api/categorias` | | Categorías con su total |
| GET | `/api/productos` | | Lista con búsqueda, filtros, orden y paginación |
| GET | `/api/productos/:id` | | Un producto |
| POST | `/api/auth/registro` | | Crear cuenta |
| POST | `/api/auth/login` | | Iniciar sesión |
| POST | `/api/auth/logout` | | Cerrar sesión |
| GET | `/api/auth/yo` | Sí | Usuario actual |
| PATCH | `/api/perfil` | Sí | Editar nombre y teléfono |
| PUT | `/api/perfil/password` | Sí | Cambiar contraseña |
| GET, POST | `/api/perfil/direcciones` | Sí | Listar y agregar direcciones |
| PUT, DELETE | `/api/perfil/direcciones/:id` | Sí | Editar y eliminar una dirección |
| GET, PUT | `/api/carrito` | Sí | Leer y guardar el carrito |
| POST | `/api/carrito/fusionar` | Sí | Unir el carrito local con el guardado |
| GET | `/api/envios` | | Tarifas de envío |
| GET, POST | `/api/pedidos` | Sí | Historial y crear pedido |
| GET | `/api/pedidos/:id` | Sí | Un pedido |
| POST | `/api/pedidos/:id/pagar`, `/verificar`, `/cancelar`, `/pago-simulado` | Sí | Acciones del pedido |
| POST | `/api/stripe/webhook` | Firma | Avisos de Stripe |
| GET | `/api/productos/:id/resenas` | | Reseñas |
| GET, PUT, DELETE | `/api/productos/:id/resenas/mia` | Sí | Mi reseña |
| GET | `/api/admin/resumen` | Admin | Cifras |
| GET, PATCH | `/api/admin/pedidos`, `/:id` | Admin | Gestionar pedidos |
| GET, POST, PUT, DELETE | `/api/admin/productos`, `/:id` | Admin | Gestionar productos |
| POST | `/api/admin/imagenes/firma` | Admin | Firma de subida |
| DELETE | `/api/admin/resenas/:id` | Admin | Moderar reseñas |
