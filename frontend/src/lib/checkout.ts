import type { InfoEnvios } from '../types';

export const DEPARTAMENTOS = [
  'Ahuachapán', 'Cabañas', 'Chalatenango', 'Cuscatlán', 'La Libertad', 'La Paz', 'La Unión',
  'Morazán', 'San Miguel', 'San Salvador', 'San Vicente', 'Santa Ana', 'Sonsonate', 'Usulután',
];

export interface DatosEntrega {
  nombre: string;
  telefono: string;
  departamento: string;
  direccion: string;
  referencias: string;
}

export type ErroresEntrega = Partial<Record<keyof DatosEntrega, string>>;

export const CAMPOS_ENTREGA = new Set(['nombre', 'telefono', 'departamento', 'direccion', 'referencias']);

/** Devuelve un mensaje por cada campo inválido. Objeto vacío = todo correcto. */
export function validar(datos: DatosEntrega): ErroresEntrega {
  const errores: ErroresEntrega = {};
  if (datos.nombre.trim().length < 3) errores.nombre = 'Escribe tu nombre completo.';
  if (!/^[267]\d{3}-?\d{4}$/.test(datos.telefono.trim())) errores.telefono = 'Usa el formato 7123-4567.';
  if (!DEPARTAMENTOS.includes(datos.departamento)) errores.departamento = 'Elige un departamento.';
  if (datos.direccion.trim().length < 10) errores.direccion = 'Escribe una dirección más completa.';
  return errores;
}

/** Mismo cálculo que hace el backend, para mostrar el total antes de pagar. Manda el del backend. */
export function costoDeEnvio(info: InfoEnvios, departamento: string, subtotal: number): number | null {
  const tarifa = info.tarifas.find((t) => t.departamento === departamento);
  if (!tarifa) return null; // todavía no eligió departamento
  return subtotal >= info.gratisDesde ? 0 : tarifa.costo;
}
