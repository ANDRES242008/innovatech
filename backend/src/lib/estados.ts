import type { EstadoPedido } from '../generated/prisma/client';

/**
 * Máquina de estados del pedido: qué cambios puede hacer un administrador.
 *
 *   PENDIENTE --(pago confirmado)--> PAGADO --> ENVIADO --> ENTREGADO
 *       |                              |
 *       +--------> CANCELADO <---------+  (con reembolso)
 *
 * PENDIENTE -> PAGADO no aparece: solo lo hace el proveedor de pago, nunca una persona.
 */
export const SIGUIENTES: Record<EstadoPedido, EstadoPedido[]> = {
  PENDIENTE: ['CANCELADO'],
  PAGADO: ['ENVIADO', 'CANCELADO'],
  ENVIADO: ['ENTREGADO'],
  ENTREGADO: [],
  CANCELADO: [],
};

/** Estados que cuentan como venta. */
export const ESTADOS_VENDIDOS: EstadoPedido[] = ['PAGADO', 'ENVIADO', 'ENTREGADO'];
