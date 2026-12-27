import { useState } from 'react';
import { dinero } from '../../lib/formato';

export interface Dia {
  dia: string; // "2026-12-27"
  total: number;
  pedidos: number;
}

const ANCHO = 720;
const ALTO = 220;
const MARGEN = { arriba: 12, derecha: 8, abajo: 26, izquierda: 48 };
const HUECO = 4;

/** "2026-12-27" -> "27 dic". Se separa el texto: new Date() lo movería de día según la zona horaria. */
function diaCorto(dia: string): string {
  const [anio, mes, numero] = dia.split('-').map(Number);
  return new Intl.DateTimeFormat('es-SV', { day: 'numeric', month: 'short' }).format(
    new Date(anio, mes - 1, numero),
  );
}

/** Tope del eje: el siguiente número "redondo" (1, 2, 2.5, 5 o 10 por potencia de diez). */
function topeRedondo(maximo: number): number {
  if (maximo <= 0) return 100;
  const potencia = 10 ** Math.floor(Math.log10(maximo));
  const paso = [1, 2, 2.5, 5, 10].find((n) => n * potencia >= maximo) ?? 10;
  return paso * potencia;
}

/** Barra con las esquinas superiores redondeadas y la base recta. */
function barra(x: number, y: number, ancho: number, alto: number): string {
  const r = Math.min(4, ancho / 2, alto);
  return `M${x},${y + alto}V${y + r}Q${x},${y} ${x + r},${y}H${x + ancho - r}Q${x + ancho},${y} ${x + ancho},${y + r}V${y + alto}Z`;
}

/** Gráfica de barras hecha con SVG, sin librerías. */
export function GraficaVentas({ dias }: { dias: Dia[] }) {
  const [activo, setActivo] = useState<number | null>(null);

  const tope = topeRedondo(Math.max(...dias.map((d) => d.total)));
  const base = ALTO - MARGEN.abajo;
  const altoUtil = base - MARGEN.arriba;
  const paso = (ANCHO - MARGEN.izquierda - MARGEN.derecha) / dias.length;
  const xDe = (i: number) => MARGEN.izquierda + i * paso;
  const yDe = (valor: number) => base - (valor / tope) * altoUtil;
  const elegido = activo === null ? null : dias[activo];

  return (
    <figure className="grafica">
      <div className="grafica-lienzo" onMouseLeave={() => setActivo(null)}>
        <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img" aria-label="Ventas por día. Los valores están en la tabla de abajo.">
          {[0, 0.5, 1].map((parte) => (
            <g key={parte}>
              <line
                className="grafica-guia"
                x1={MARGEN.izquierda}
                x2={ANCHO - MARGEN.derecha}
                y1={yDe(tope * parte)}
                y2={yDe(tope * parte)}
              />
              <text className="grafica-texto" x={MARGEN.izquierda - 8} y={yDe(tope * parte) + 4} textAnchor="end">
                ${(tope * parte).toLocaleString('en-US')}
              </text>
            </g>
          ))}

          {dias.map((d, i) => (
            <g key={d.dia} onMouseEnter={() => setActivo(i)} onClick={() => setActivo(i)}>
              {d.total > 0 && (
                <path
                  className={i === activo ? 'grafica-barra activa' : 'grafica-barra'}
                  d={barra(xDe(i) + HUECO / 2, yDe(d.total), paso - HUECO, base - yDe(d.total))}
                />
              )}
              {/* Zona sensible de toda la altura: una barra baja también se puede señalar */}
              <rect x={xDe(i)} y={MARGEN.arriba} width={paso} height={altoUtil} fill="transparent" />
              {(dias.length - 1 - i) % 7 === 0 && (
                <text className="grafica-texto" x={xDe(i) + paso / 2} y={ALTO - 6} textAnchor="middle">
                  {diaCorto(d.dia)}
                </text>
              )}
            </g>
          ))}
        </svg>

        {elegido && activo !== null && (
          <div
            className="grafica-detalle"
            style={{ left: `${Math.min(Math.max(((xDe(activo) + paso / 2) / ANCHO) * 100, 14), 86)}%` }}
          >
            <strong>{dinero(elegido.total)}</strong>
            <span>
              {diaCorto(elegido.dia)} · {elegido.pedidos} {elegido.pedidos === 1 ? 'pedido' : 'pedidos'}
            </span>
          </div>
        )}
      </div>

      <details>
        <summary>Ver como tabla</summary>
        <div className="admin-tabla">
          <table>
            <thead>
              <tr>
                <th scope="col">Día</th>
                <th scope="col" className="numero">Pedidos</th>
                <th scope="col" className="numero">Ventas</th>
              </tr>
            </thead>
            <tbody>
              {dias.map((d) => (
                <tr key={d.dia}>
                  <th scope="row">{diaCorto(d.dia)}</th>
                  <td className="numero">{d.pedidos}</td>
                  <td className="numero">{dinero(d.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
