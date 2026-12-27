export const DEPARTAMENTOS = [
  'Ahuachapán', 'Cabañas', 'Chalatenango', 'Cuscatlán', 'La Libertad', 'La Paz', 'La Unión',
  'Morazán', 'San Miguel', 'San Salvador', 'San Vicente', 'Santa Ana', 'Sonsonate', 'Usulután',
];

export interface DatosEntrega {
  nombre: string;
  correo: string;
  telefono: string;
  departamento: string;
  direccion: string;
}

export type ErroresEntrega = Partial<Record<keyof DatosEntrega, string>>;

export const DATOS_VACIOS: DatosEntrega = {
  nombre: '',
  correo: '',
  telefono: '',
  departamento: '',
  direccion: '',
};

/** Devuelve un mensaje por cada campo inválido. Objeto vacío = todo correcto. */
export function validar(datos: DatosEntrega): ErroresEntrega {
  const errores: ErroresEntrega = {};
  if (datos.nombre.trim().length < 3) errores.nombre = 'Escribe tu nombre completo.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo.trim())) errores.correo = 'Escribe un correo válido.';
  if (!/^[267]\d{3}-?\d{4}$/.test(datos.telefono.trim())) errores.telefono = 'Usa el formato 7123-4567.';
  if (!DEPARTAMENTOS.includes(datos.departamento)) errores.departamento = 'Elige un departamento.';
  if (datos.direccion.trim().length < 10) errores.direccion = 'Escribe una dirección más completa.';
  return errores;
}
