import type { NavigateFunction } from 'react-router';
import { guardarYSalir } from '../store/sesion';

/** Lleva al cliente a pagar: a una ruta de la tienda (pago simulado) o a la página de Stripe. */
export async function irAPagar(urlPago: string, navegar: NavigateFunction): Promise<void> {
  if (urlPago.startsWith('/')) {
    navegar(urlPago);
    return;
  }
  await guardarYSalir();
  window.location.assign(urlPago);
}
