import { useState } from 'react';
import type { FormEvent } from 'react';
import { hayFiltrosActivos } from '../lib/filtros';
import type { Filtros } from '../types';
import './PanelFiltros.css';

interface Props {
  filtros: Filtros;
  marcas: { marca: string; total: number }[];
  onCambiar: (cambios: Partial<Filtros>) => void;
  onLimpiar: () => void;
}

const aTexto = (n: number | null) => (n === null ? '' : String(n));

function aNumero(texto: string): number | null {
  if (texto.trim() === '') return null;
  const n = Number(texto);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function PanelFiltros({ filtros, marcas, onCambiar, onLimpiar }: Props) {
  // El precio se escribe en estado local y solo se aplica al enviar,
  // para no recalcular la lista en cada tecla.
  const [min, setMin] = useState(aTexto(filtros.precioMin));
  const [max, setMax] = useState(aTexto(filtros.precioMax));

  function aplicarPrecio(evento: FormEvent) {
    evento.preventDefault();
    onCambiar({ precioMin: aNumero(min), precioMax: aNumero(max) });
  }

  function alternarMarca(marca: string) {
    const marcasNuevas = filtros.marcas.includes(marca)
      ? filtros.marcas.filter((m) => m !== marca)
      : [...filtros.marcas, marca];
    onCambiar({ marcas: marcasNuevas });
  }

  function limpiar() {
    setMin('');
    setMax('');
    onLimpiar();
  }

  return (
    <div className="filtros">
      <div className="filtros-encabezado">
        <h2 className="subtitulo">Filtros</h2>
        {hayFiltrosActivos(filtros) && (
          <button type="button" className="boton-texto" onClick={limpiar}>
            Limpiar
          </button>
        )}
      </div>

      <label className="filtros-casilla">
        <input
          type="checkbox"
          checked={filtros.soloOfertas}
          onChange={(evento) => onCambiar({ soloOfertas: evento.target.checked })}
        />
        Solo ofertas
      </label>

      <form className="filtros-precio" onSubmit={aplicarPrecio}>
        <fieldset>
          <legend>Precio (USD)</legend>
          <div className="filtros-rango">
            <label>
              <span className="sr-only">Precio mínimo</span>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                placeholder="Mín"
                value={min}
                onChange={(evento) => setMin(evento.target.value)}
              />
            </label>
            <span aria-hidden="true">–</span>
            <label>
              <span className="sr-only">Precio máximo</span>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                placeholder="Máx"
                value={max}
                onChange={(evento) => setMax(evento.target.value)}
              />
            </label>
            <button type="submit" className="boton boton-secundario">
              Aplicar
            </button>
          </div>
        </fieldset>
      </form>

      {marcas.length > 1 && (
        <fieldset className="filtros-marcas">
          <legend>Marca</legend>
          <ul>
            {marcas.map(({ marca, total }) => (
              <li key={marca}>
                <label className="filtros-casilla">
                  <input
                    type="checkbox"
                    checked={filtros.marcas.includes(marca)}
                    onChange={() => alternarMarca(marca)}
                  />
                  {marca} <span className="filtros-total">({total})</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}
    </div>
  );
}
