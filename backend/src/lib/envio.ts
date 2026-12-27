export const DEPARTAMENTOS = [
  'Ahuachapán', 'Cabañas', 'Chalatenango', 'Cuscatlán', 'La Libertad', 'La Paz', 'La Unión',
  'Morazán', 'San Miguel', 'San Salvador', 'San Vicente', 'Santa Ana', 'Sonsonate', 'Usulután',
] as const;

export type Departamento = (typeof DEPARTAMENTOS)[number];

/** Tarifas en centavos. Valores de ejemplo para la demostración. */
const TARIFAS: Record<Departamento, number> = {
  'San Salvador': 300,
  'La Libertad': 300,
  Cuscatlán: 400,
  'La Paz': 400,
  Cabañas: 450,
  Chalatenango: 450,
  'San Vicente': 450,
  'Santa Ana': 450,
  Sonsonate: 450,
  Ahuachapán: 500,
  Usulután: 500,
  'San Miguel': 550,
  Morazán: 600,
  'La Unión': 600,
};

/** Desde este subtotal (en centavos) el envío es gratis. */
export const ENVIO_GRATIS_DESDE = 10_000;

/** Record obliga a TypeScript a exigir una tarifa por cada departamento. */
export function costoDeEnvio(departamento: Departamento, subtotalCentavos: number): number {
  return subtotalCentavos >= ENVIO_GRATIS_DESDE ? 0 : TARIFAS[departamento];
}

export const listaDeTarifas = () => DEPARTAMENTOS.map((nombre) => ({ nombre, centavos: TARIFAS[nombre] }));
