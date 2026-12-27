/**
 * Documentación de la API en formato OpenAPI 3.
 * Swagger UI la muestra en /api/docs y permite probar cada endpoint.
 */

const json = (schema: object) => ({ content: { 'application/json': { schema } } });
const ref = (nombre: string) => ({ $ref: `#/components/schemas/${nombre}` });
const respuesta = (descripcion: string, schema?: object) => ({
  description: descripcion,
  ...(schema ? json(schema) : {}),
});

const error400 = respuesta('Datos inválidos', ref('Error'));
const error401 = respuesta('Sin sesión', ref('Error'));
const error404 = respuesta('No existe', ref('Error'));
const conSesion = [{ cookieSesion: [] }];
const parametroId = { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } };

const error403 = respuesta('Sin permiso', ref('Error'));
const error409 = respuesta('Conflicto con el estado actual', ref('Error'));
const parametroPagina = { name: 'pagina', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } };
const parametroProducto = { ...parametroId, name: 'productoId' };
const paginaDe = (nombre: string) => ({
  type: 'object',
  properties: {
    datos: { type: 'array', items: ref(nombre) },
    total: { type: 'integer' },
    pagina: { type: 'integer' },
    paginas: { type: 'integer' },
  },
});
const accionDePedido = (summary: string) => ({
  post: {
    tags: ['Pedidos'],
    summary,
    security: conSesion,
    parameters: [parametroId],
    responses: { 200: respuesta('Pedido actualizado', ref('Pedido')), 401: error401, 404: error404, 409: error409 },
  },
});
const deAdmin = { tags: ['Administración'], security: conSesion };

export const documentoOpenApi = {
  openapi: '3.0.3',
  info: {
    title: 'INNOVATECH API',
    version: '0.4.0',
    description:
      'API de la tienda INNOVATECH: catálogo, usuarios, carrito, pedidos, pagos, reseñas y administración. ' +
      'La sesión viaja en una cookie httpOnly; para probar las rutas protegidas, ' +
      'ejecuta primero POST /auth/login (demo@innovatech.test o admin-demo@innovatech.test, contraseña Demo1234).',
  },
  servers: [{ url: '/api' }],
  tags: [
    { name: 'Catálogo' },
    { name: 'Autenticación' },
    { name: 'Perfil' },
    { name: 'Carrito' },
    { name: 'Pedidos' },
    { name: 'Reseñas' },
    { name: 'Administración' },
    { name: 'Sistema' },
  ],
  paths: {
    '/salud': {
      get: {
        tags: ['Sistema'],
        summary: 'Comprueba que la API y la base de datos responden',
        responses: { 200: respuesta('En línea', { type: 'object', properties: { estado: { type: 'string' } } }) },
      },
    },
    '/envios': {
      get: {
        tags: ['Pedidos'],
        summary: 'Tarifas de envío por departamento y proveedor de pago activo',
        responses: { 200: respuesta('Tarifas', { type: 'object' }) },
      },
    },
    '/pedidos': {
      get: {
        tags: ['Pedidos'],
        summary: 'Historial del usuario',
        security: conSesion,
        parameters: [parametroPagina],
        responses: { 200: respuesta('Pedidos', paginaDe('Pedido')), 401: error401 },
      },
      post: {
        tags: ['Pedidos'],
        summary: 'Crea un pedido, aparta el stock y devuelve la página de pago',
        description: 'Repetir la petición con la misma claveIdempotencia devuelve el mismo pedido.',
        security: conSesion,
        requestBody: json(ref('PedidoNuevo')),
        responses: {
          201: respuesta('Pedido creado', {
            type: 'object',
            properties: { pedido: ref('Pedido'), urlPago: { type: 'string', nullable: true } },
          }),
          400: error400,
          401: error401,
          409: respuesta('Sin existencias, precio distinto o demasiados pedidos sin pagar', ref('Error')),
          502: respuesta('Stripe no respondió; el pedido se canceló', ref('Error')),
        },
      },
    },
    '/pedidos/{id}': {
      get: {
        tags: ['Pedidos'],
        summary: 'Un pedido propio',
        security: conSesion,
        parameters: [parametroId],
        responses: { 200: respuesta('Pedido', ref('Pedido')), 401: error401, 404: error404 },
      },
    },
    '/pedidos/{id}/verificar': accionDePedido('Consulta el pago a Stripe y actualiza el pedido'),
    '/pedidos/{id}/cancelar': accionDePedido('Cancela un pedido sin pagar y devuelve el stock'),
    '/pedidos/{id}/pago-simulado': accionDePedido('Aprueba el pago (solo sin Stripe configurado)'),
    '/pedidos/{id}/pagar': {
      post: {
        tags: ['Pedidos'],
        summary: 'Página de pago de un pedido pendiente',
        security: conSesion,
        parameters: [parametroId],
        responses: {
          200: respuesta('Página de pago', { type: 'object', properties: { urlPago: { type: 'string' } } }),
          401: error401,
          404: error404,
          409: error409,
        },
      },
    },
    '/stripe/webhook': {
      post: {
        tags: ['Pedidos'],
        summary: 'Avisos de Stripe (requiere firma en el encabezado stripe-signature)',
        responses: { 200: respuesta('Recibido', { type: 'object' }), 400: respuesta('Firma no válida', ref('Error')) },
      },
    },
    '/productos/{productoId}/resenas': {
      get: {
        tags: ['Reseñas'],
        summary: 'Reseñas de un producto, con promedio y distribución',
        parameters: [parametroProducto, parametroPagina],
        responses: { 200: respuesta('Reseñas', { type: 'object' }) },
      },
    },
    '/productos/{productoId}/resenas/mia': {
      get: {
        tags: ['Reseñas'],
        summary: 'Mi reseña y si puedo opinar',
        security: conSesion,
        parameters: [parametroProducto],
        responses: { 200: respuesta('Mi reseña', { type: 'object' }), 401: error401 },
      },
      put: {
        tags: ['Reseñas'],
        summary: 'Crea o reemplaza mi reseña (solo si compré el producto)',
        security: conSesion,
        parameters: [parametroProducto],
        requestBody: json(ref('ResenaNueva')),
        responses: { 204: respuesta('Guardada'), 400: error400, 401: error401, 403: error403 },
      },
      delete: {
        tags: ['Reseñas'],
        summary: 'Elimina mi reseña',
        security: conSesion,
        parameters: [parametroProducto],
        responses: { 204: respuesta('Eliminada'), 401: error401, 404: error404 },
      },
    },
    '/admin/resumen': {
      get: {
        ...deAdmin,
        summary: 'Cifras de los últimos 30 días',
        responses: { 200: respuesta('Resumen', { type: 'object' }), 401: error401, 403: error403 },
      },
    },
    '/admin/pedidos': {
      get: {
        ...deAdmin,
        summary: 'Todos los pedidos',
        parameters: [
          parametroPagina,
          { name: 'estado', in: 'query', schema: ref('EstadoPedido') },
          { name: 'numero', in: 'query', schema: { type: 'string' }, example: 'INV-000012' },
        ],
        responses: { 200: respuesta('Pedidos', paginaDe('Pedido')), 401: error401, 403: error403 },
      },
    },
    '/admin/pedidos/{id}': {
      get: {
        ...deAdmin,
        summary: 'Un pedido con los datos del cliente',
        parameters: [parametroId],
        responses: { 200: respuesta('Pedido', ref('Pedido')), 403: error403, 404: error404 },
      },
      patch: {
        ...deAdmin,
        summary: 'Cambia el estado. Cancelar un pedido pagado también lo reembolsa',
        parameters: [parametroId],
        requestBody: json({ type: 'object', required: ['estado'], properties: { estado: ref('EstadoPedido') } }),
        responses: { 200: respuesta('Pedido', ref('Pedido')), 403: error403, 404: error404, 409: error409 },
      },
    },
    '/admin/productos': {
      get: {
        ...deAdmin,
        summary: 'Productos, incluidos los retirados',
        parameters: [
          parametroPagina,
          { name: 'q', in: 'query', schema: { type: 'string' } },
          { name: 'estado', in: 'query', schema: { type: 'string', enum: ['activos', 'inactivos', 'stock-bajo'] } },
        ],
        responses: { 200: respuesta('Productos', paginaDe('Producto')), 403: error403 },
      },
      post: {
        ...deAdmin,
        summary: 'Crea un producto',
        requestBody: json(ref('ProductoNuevo')),
        responses: { 201: respuesta('Producto', ref('Producto')), 400: error400, 403: error403 },
      },
    },
    '/admin/productos/{id}': {
      get: {
        ...deAdmin,
        summary: 'Un producto, aunque esté retirado',
        parameters: [parametroId],
        responses: { 200: respuesta('Producto', ref('Producto')), 403: error403, 404: error404 },
      },
      put: {
        ...deAdmin,
        summary: 'Edita un producto. stockLeido es el stock que se tenía en pantalla',
        parameters: [parametroId],
        requestBody: json({
          allOf: [
            ref('ProductoNuevo'),
            { type: 'object', required: ['stockLeido'], properties: { stockLeido: { type: 'integer' } } },
          ],
        }),
        responses: { 200: respuesta('Producto', ref('Producto')), 400: error400, 403: error403, 409: error409 },
      },
      delete: {
        ...deAdmin,
        summary: 'Retira el producto de la venta (borrado lógico)',
        parameters: [parametroId],
        responses: { 204: respuesta('Retirado'), 403: error403, 404: error404 },
      },
    },
    '/admin/imagenes/firma': {
      post: {
        ...deAdmin,
        summary: 'Firma para subir una imagen a Cloudinary desde el navegador',
        responses: {
          200: respuesta('Firma', { type: 'object' }),
          403: error403,
          503: respuesta('Cloudinary no está configurado', ref('Error')),
        },
      },
    },
    '/admin/resenas/{id}': {
      delete: {
        ...deAdmin,
        summary: 'Elimina una reseña',
        parameters: [parametroId],
        responses: { 204: respuesta('Eliminada'), 403: error403, 404: error404 },
      },
    },
    '/categorias': {
      get: {
        tags: ['Catálogo'],
        summary: 'Lista de categorías con su total de productos',
        responses: { 200: respuesta('Categorías', { type: 'array', items: ref('Categoria') }) },
      },
    },
    '/productos': {
      get: {
        tags: ['Catálogo'],
        summary: 'Lista de productos con búsqueda, filtros, orden y paginación',
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Texto a buscar (ignora acentos)' },
          { name: 'categoria', in: 'query', schema: { type: 'string' }, example: 'celulares' },
          {
            name: 'marca',
            in: 'query',
            schema: { type: 'array', items: { type: 'string' } },
            description: 'Se puede repetir. "Otras" = productos sin marca',
          },
          { name: 'min', in: 'query', schema: { type: 'number', minimum: 0 } },
          { name: 'max', in: 'query', schema: { type: 'number', minimum: 0 } },
          { name: 'ofertas', in: 'query', schema: { type: 'string', enum: ['1'] } },
          { name: 'ids', in: 'query', schema: { type: 'string' }, example: '17,23', description: 'Ids separados por coma' },
          {
            name: 'orden',
            in: 'query',
            schema: { type: 'string', enum: ['relevancia', 'precio-asc', 'precio-desc', 'descuento', 'nombre'] },
          },
          { name: 'pagina', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'porPagina', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 24 } },
        ],
        responses: { 200: respuesta('Página de resultados', ref('PaginaProductos')), 400: error400 },
      },
    },
    '/productos/{id}': {
      get: {
        tags: ['Catálogo'],
        summary: 'Un producto',
        parameters: [parametroId],
        responses: { 200: respuesta('Producto', ref('Producto')), 404: error404 },
      },
    },
    '/auth/registro': {
      post: {
        tags: ['Autenticación'],
        summary: 'Crea una cuenta e inicia sesión',
        requestBody: json(ref('Registro')),
        responses: {
          201: respuesta('Cuenta creada', ref('Usuario')),
          400: error400,
          409: respuesta('El correo ya está registrado', ref('Error')),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Autenticación'],
        summary: 'Inicia sesión',
        requestBody: json(ref('Login')),
        responses: {
          200: respuesta('Sesión iniciada', ref('Usuario')),
          401: respuesta('Correo o contraseña incorrectos', ref('Error')),
        },
      },
    },
    '/auth/logout': {
      post: { tags: ['Autenticación'], summary: 'Cierra la sesión', responses: { 204: respuesta('Sesión cerrada') } },
    },
    '/auth/yo': {
      get: {
        tags: ['Autenticación'],
        summary: 'Usuario de la sesión actual',
        security: conSesion,
        responses: { 200: respuesta('Usuario', ref('Usuario')), 401: error401 },
      },
    },
    '/perfil': {
      patch: {
        tags: ['Perfil'],
        summary: 'Actualiza nombre y teléfono',
        security: conSesion,
        requestBody: json(ref('Perfil')),
        responses: { 200: respuesta('Perfil actualizado', ref('Usuario')), 400: error400, 401: error401 },
      },
    },
    '/perfil/password': {
      put: {
        tags: ['Perfil'],
        summary: 'Cambia la contraseña',
        security: conSesion,
        requestBody: json(ref('CambioPassword')),
        responses: { 204: respuesta('Contraseña cambiada'), 400: error400, 401: error401 },
      },
    },
    '/perfil/direcciones': {
      get: {
        tags: ['Perfil'],
        summary: 'Direcciones del usuario',
        security: conSesion,
        responses: { 200: respuesta('Direcciones', { type: 'array', items: ref('Direccion') }), 401: error401 },
      },
      post: {
        tags: ['Perfil'],
        summary: 'Agrega una dirección (máximo 5)',
        security: conSesion,
        requestBody: json(ref('DireccionNueva')),
        responses: { 201: respuesta('Dirección creada', ref('Direccion')), 400: error400, 401: error401 },
      },
    },
    '/perfil/direcciones/{id}': {
      put: {
        tags: ['Perfil'],
        summary: 'Edita una dirección',
        security: conSesion,
        parameters: [parametroId],
        requestBody: json(ref('DireccionNueva')),
        responses: { 200: respuesta('Dirección actualizada', ref('Direccion')), 400: error400, 401: error401, 404: error404 },
      },
      delete: {
        tags: ['Perfil'],
        summary: 'Elimina una dirección',
        security: conSesion,
        parameters: [parametroId],
        responses: { 204: respuesta('Eliminada'), 401: error401, 404: error404 },
      },
    },
    '/carrito': {
      get: {
        tags: ['Carrito'],
        summary: 'Carrito guardado del usuario',
        security: conSesion,
        responses: { 200: respuesta('Carrito', ref('Carrito')), 401: error401 },
      },
      put: {
        tags: ['Carrito'],
        summary: 'Reemplaza el carrito completo',
        security: conSesion,
        requestBody: json(ref('Carrito')),
        responses: { 200: respuesta('Carrito guardado', ref('Carrito')), 400: error400, 401: error401 },
      },
    },
    '/carrito/fusionar': {
      post: {
        tags: ['Carrito'],
        summary: 'Une el carrito del navegador con el guardado (al iniciar sesión)',
        security: conSesion,
        requestBody: json(ref('Carrito')),
        responses: { 200: respuesta('Carrito resultante', ref('Carrito')), 400: error400, 401: error401 },
      },
    },
  },
  components: {
    securitySchemes: {
      cookieSesion: { type: 'apiKey', in: 'cookie', name: 'sesion' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          mensaje: { type: 'string', example: 'Datos inválidos.' },
          detalles: {
            type: 'object',
            additionalProperties: { type: 'string' },
            example: { correo: 'Escribe un correo válido.' },
          },
        },
      },
      Categoria: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'celulares' },
          nombre: { type: 'string', example: 'Celulares' },
          total: { type: 'integer', example: 15 },
        },
      },
      Producto: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 17 },
          nombre: { type: 'string', example: 'Galaxy S24 Ultra' },
          marca: { type: 'string', nullable: true, example: 'Samsung' },
          categoria: { type: 'string', example: 'celulares' },
          categoriaNombre: { type: 'string', example: 'Celulares' },
          precio: { type: 'number', example: 1000 },
          precioOriginal: { type: 'number', nullable: true, example: 1200 },
          descuento: { type: 'integer', example: 17 },
          imagen: { type: 'string' },
          imagenes: { type: 'object', additionalProperties: { type: 'string' } },
          especificaciones: { type: 'object', additionalProperties: { type: 'string' } },
          stock: { type: 'integer', example: 25 },
        },
      },
      PaginaProductos: {
        type: 'object',
        properties: {
          datos: { type: 'array', items: ref('Producto') },
          total: { type: 'integer', example: 290 },
          pagina: { type: 'integer', example: 1 },
          porPagina: { type: 'integer', example: 24 },
          paginas: { type: 'integer', example: 13 },
          marcas: {
            type: 'array',
            items: {
              type: 'object',
              properties: { marca: { type: 'string' }, total: { type: 'integer' } },
            },
          },
        },
      },
      Usuario: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          nombre: { type: 'string' },
          correo: { type: 'string', format: 'email' },
          telefono: { type: 'string', nullable: true },
          rol: { type: 'string', enum: ['CLIENTE', 'ADMIN'] },
        },
      },
      Registro: {
        type: 'object',
        required: ['nombre', 'correo', 'password'],
        properties: {
          nombre: { type: 'string', example: 'Ana Pérez' },
          correo: { type: 'string', format: 'email', example: 'ana@correo.com' },
          password: { type: 'string', minLength: 8, example: 'Segura123', description: 'Al menos una letra y un número' },
        },
      },
      Login: {
        type: 'object',
        required: ['correo', 'password'],
        properties: {
          correo: { type: 'string', format: 'email', example: 'demo@innovatech.test' },
          password: { type: 'string', example: 'Demo1234' },
        },
      },
      Perfil: {
        type: 'object',
        required: ['nombre', 'telefono'],
        properties: {
          nombre: { type: 'string' },
          telefono: { type: 'string', nullable: true, example: '7123-4567' },
        },
      },
      EstadoPedido: { type: 'string', enum: ['PENDIENTE', 'PAGADO', 'ENVIADO', 'ENTREGADO', 'CANCELADO'] },
      PedidoNuevo: {
        type: 'object',
        required: ['claveIdempotencia', 'nombre', 'telefono', 'departamento', 'direccion', 'items', 'totalEsperado'],
        properties: {
          claveIdempotencia: { type: 'string', format: 'uuid' },
          nombre: { type: 'string', example: 'Ana López' },
          telefono: { type: 'string', example: '7123-4567' },
          departamento: { type: 'string', example: 'San Salvador' },
          direccion: { type: 'string', example: 'Colonia Escalón, calle 5, casa 10' },
          referencias: { type: 'string', nullable: true },
          items: {
            type: 'array',
            items: {
              type: 'object',
              required: ['id', 'cantidad'],
              properties: { id: { type: 'integer', example: 1 }, cantidad: { type: 'integer', example: 2 } },
            },
          },
          totalEsperado: { type: 'number', example: 16.98, description: 'Total que vio el cliente, con envío' },
        },
      },
      Pedido: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          numero: { type: 'string', example: 'INV-000012' },
          estado: ref('EstadoPedido'),
          subtotal: { type: 'number' },
          envio: { type: 'number' },
          total: { type: 'number' },
          iva: { type: 'number', description: 'IVA incluido en el total' },
          entrega: { type: 'object' },
          proveedor: { type: 'string', enum: ['SIMULADO', 'STRIPE'] },
          fechas: { type: 'object' },
          items: { type: 'array', items: { type: 'object' } },
        },
      },
      ProductoNuevo: {
        type: 'object',
        required: ['nombre', 'marca', 'categoria', 'precio', 'precioOriginal', 'imagen', 'especificaciones', 'stock', 'activo'],
        properties: {
          nombre: { type: 'string' },
          marca: { type: 'string', nullable: true },
          categoria: { type: 'string', example: 'gadgets' },
          precio: { type: 'number', example: 19.99 },
          precioOriginal: { type: 'number', nullable: true },
          imagen: { type: 'string', example: '/images/gadget/adaptador-otg.webp' },
          especificaciones: { type: 'object', additionalProperties: { type: 'string' } },
          stock: { type: 'integer', example: 25 },
          activo: { type: 'boolean' },
        },
      },
      ResenaNueva: {
        type: 'object',
        required: ['estrellas'],
        properties: {
          estrellas: { type: 'integer', minimum: 1, maximum: 5 },
          comentario: { type: 'string', maxLength: 500, nullable: true },
        },
      },
      CambioPassword: {
        type: 'object',
        required: ['actual', 'nueva'],
        properties: { actual: { type: 'string' }, nueva: { type: 'string', minLength: 8 } },
      },
      DireccionNueva: {
        type: 'object',
        required: ['departamento', 'direccion'],
        properties: {
          etiqueta: { type: 'string', example: 'Casa' },
          departamento: { type: 'string', example: 'San Salvador' },
          direccion: { type: 'string', example: 'Colonia Escalón, calle 5, casa 10' },
          referencias: { type: 'string', nullable: true },
          predeterminada: { type: 'boolean' },
        },
      },
      Direccion: {
        allOf: [ref('DireccionNueva'), { type: 'object', properties: { id: { type: 'integer' } } }],
      },
      Carrito: {
        type: 'object',
        required: ['items'],
        properties: {
          items: {
            type: 'array',
            items: {
              type: 'object',
              required: ['id', 'cantidad'],
              properties: {
                id: { type: 'integer', example: 17 },
                cantidad: { type: 'integer', minimum: 1, maximum: 99, example: 2 },
                imagen: { type: 'string', nullable: true },
              },
            },
          },
        },
      },
    },
  },
};
