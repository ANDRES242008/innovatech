/**
 * El dinero se suma en centavos enteros. Con decimales, 0.1 + 0.2 no es 0.3;
 * con enteros no hay error de redondeo. Stripe también trabaja en centavos.
 */
export const aCentavos = (valor: { toString(): string }) => Math.round(Number(valor) * 100);
export const aDolares = (centavos: number) => centavos / 100;

export const TASA_IVA = 0.13;

/** Los precios ya incluyen IVA: esto calcula qué parte del total es impuesto. */
export function ivaIncluido(totalCentavos: number): number {
  return totalCentavos - Math.round(totalCentavos / (1 + TASA_IVA));
}
