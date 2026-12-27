import { create } from 'zustand';
import { ErrorApi, api, conReintentos } from '../lib/api';
import type { ItemCarrito, Usuario } from '../types';
import { useCarrito } from './carrito';

interface EstadoSesion {
  usuario: Usuario | null;
  /** 'cargando' hasta saber si hay una sesión guardada en la cookie */
  estado: 'cargando' | 'listo';
  iniciar: () => Promise<void>;
  entrar: (correo: string, password: string) => Promise<void>;
  registrar: (datos: { nombre: string; correo: string; password: string }) => Promise<void>;
  salir: () => Promise<void>;
  actualizar: (usuario: Usuario) => void;
}

// ---------- Sincronización del carrito con el servidor ----------

const ESPERA_MS = 600;
let temporizador: ReturnType<typeof setTimeout> | undefined;
let aplicandoServidor = false;

function ponerCarrito(items: ItemCarrito[]) {
  aplicandoServidor = true; // este cambio viene del servidor: no hay que reenviarlo
  useCarrito.setState({ items });
  aplicandoServidor = false;
}

// Última sincronización en curso, para no pisarla con otra
let sincronizando: Promise<void> = Promise.resolve();

function fusionarCarrito(): Promise<void> {
  sincronizando = fusionar();
  return sincronizando;
}

/** Al iniciar sesión: une el carrito del navegador con el guardado en la cuenta. */
async function fusionar() {
  try {
    if (useCarrito.getState().items.length === 0) {
      // Nada que unir: solo leer. Así no se reescribe el carrito mientras un pago lo vacía
      ponerCarrito((await api<{ items: ItemCarrito[] }>('/carrito')).items);
      return;
    }
    const { items } = await api<{ items: ItemCarrito[] }>('/carrito/fusionar', {
      metodo: 'POST',
      cuerpo: { items: useCarrito.getState().items },
    });
    ponerCarrito(items);
  } catch {
    // Si falla, el carrito local sigue funcionando; se reintenta al siguiente cambio
  }
}

async function guardarCarrito() {
  clearTimeout(temporizador);
  temporizador = undefined;
  try {
    await api('/carrito', { metodo: 'PUT', cuerpo: { items: useCarrito.getState().items } });
  } catch (error) {
    // La sesión expiró: se sigue como visitante
    if (error instanceof ErrorApi && error.estado === 401) useSesion.setState({ usuario: null });
  }
}

/** Trae el carrito del servidor. Tras un pago, lo comprado ya no está. */
export async function recargarCarrito(): Promise<void> {
  await sincronizando;
  if (temporizador) return; // hay un cambio local sin guardar: ese manda
  try {
    ponerCarrito((await api<{ items: ItemCarrito[] }>('/carrito')).items);
  } catch {
    // se queda el carrito local
  }
}

/**
 * Antes de salir hacia Stripe: guarda el carrito en la cuenta y limpia la copia
 * del navegador. Al volver se lee del servidor: vacío si pagó, completo si no.
 * Sin esto, la copia local devolvería al carrito lo que ya se compró.
 */
export async function guardarYSalir(): Promise<void> {
  await guardarCarrito();
  ponerCarrito([]);
}

// Botón "atrás" desde Stripe: algunos navegadores muestran la página congelada,
// sin volver a ejecutar nada. Se pide el carrito de nuevo.
window.addEventListener('pageshow', (evento) => {
  if (evento.persisted && useSesion.getState().usuario) void recargarCarrito();
});

// ---------- Store ----------

export const useSesion = create<EstadoSesion>()((set, get) => ({
  usuario: null,
  estado: 'cargando',

  iniciar: async () => {
    try {
      const usuario = await conReintentos(() => api<Usuario>('/auth/yo'));
      set({ usuario, estado: 'listo' });
      await fusionarCarrito();
    } catch {
      set({ usuario: null, estado: 'listo' }); // sin sesión: visitante
    }
  },

  entrar: async (correo, password) => {
    const usuario = await api<Usuario>('/auth/login', { metodo: 'POST', cuerpo: { correo, password } });
    set({ usuario, estado: 'listo' });
    await fusionarCarrito();
  },

  registrar: async (datos) => {
    const usuario = await api<Usuario>('/auth/registro', { metodo: 'POST', cuerpo: datos });
    set({ usuario, estado: 'listo' });
    await fusionarCarrito();
  },

  salir: async () => {
    if (temporizador) await guardarCarrito(); // no perder el último cambio
    await api('/auth/logout', { metodo: 'POST' }).catch(() => undefined);
    set({ usuario: null });
    // El carrito queda guardado en la cuenta; el navegador se limpia para el siguiente usuario
    useCarrito.getState().vaciar();
  },

  actualizar: (usuario) => {
    if (get().usuario) set({ usuario });
  },
}));

// Cada cambio del carrito se guarda en la cuenta, esperando a que el usuario
// deje de hacer clic (debounce) para no enviar una petición por cada toque.
useCarrito.subscribe((estado, previo) => {
  if (aplicandoServidor || estado.items === previo.items) return;
  if (!useSesion.getState().usuario) return;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => void guardarCarrito(), ESPERA_MS);
});
