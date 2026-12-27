import { useId, useMemo, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import { useCatalogo } from '../hooks/useCatalogo';
import { buscar } from '../lib/filtros';
import { dinero } from '../lib/formato';
import { IconoBuscar } from './Iconos';
import { ImagenProducto } from './ImagenProducto';

const MAX_SUGERENCIAS = 6;
const MIN_LETRAS = 2;

/**
 * Búsqueda con autocompletado (patrón "combobox" de accesibilidad).
 * ↑ ↓ mueven la selección, Enter abre, Esc cierra.
 */
export function Buscador() {
  const { catalogo } = useCatalogo();
  const navegar = useNavigate();
  const idLista = useId();
  const contenedor = useRef<HTMLFormElement>(null);

  const [texto, setTexto] = useState('');
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(-1);

  const sugerencias = useMemo(() => {
    if (!catalogo || texto.trim().length < MIN_LETRAS) return [];
    return buscar(catalogo.productos, texto).slice(0, MAX_SUGERENCIAS);
  }, [catalogo, texto]);

  const mostrarLista = abierto && texto.trim().length >= MIN_LETRAS;

  function cerrar() {
    setAbierto(false);
    setActivo(-1);
  }

  function irAProducto(id: number) {
    cerrar();
    setTexto('');
    navegar(`/producto/${id}`);
  }

  function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    const consulta = texto.trim();
    if (activo >= 0 && sugerencias[activo]) {
      irAProducto(sugerencias[activo].id);
    } else if (consulta) {
      cerrar();
      navegar(`/productos?q=${encodeURIComponent(consulta)}`);
    }
  }

  function alPresionarTecla(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key === 'Escape') {
      cerrar();
      return;
    }
    if (!mostrarLista || sugerencias.length === 0) return;

    if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      setActivo((i) => (i + 1) % sugerencias.length);
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      setActivo((i) => (i <= 0 ? sugerencias.length - 1 : i - 1));
    }
  }

  return (
    <form
      ref={contenedor}
      className="buscador"
      role="search"
      onSubmit={alEnviar}
      onBlur={(evento) => {
        // Cerrar solo si el foco salió del buscador completo
        if (!contenedor.current?.contains(evento.relatedTarget)) cerrar();
      }}
    >
      <input
        type="search"
        className="buscador-campo"
        placeholder="¿Qué estás buscando?"
        aria-label="Buscar productos"
        role="combobox"
        aria-expanded={mostrarLista}
        aria-controls={idLista}
        aria-autocomplete="list"
        aria-activedescendant={activo >= 0 ? `${idLista}-${activo}` : undefined}
        autoComplete="off"
        value={texto}
        onChange={(evento) => {
          setTexto(evento.target.value);
          setAbierto(true);
          setActivo(-1);
        }}
        onFocus={() => setAbierto(true)}
        onKeyDown={alPresionarTecla}
      />
      <button type="submit" className="buscador-boton" aria-label="Buscar">
        <IconoBuscar />
      </button>

      {mostrarLista && (
        <ul id={idLista} className="buscador-lista" role="listbox" aria-label="Sugerencias">
          {sugerencias.length === 0 && (
            <li className="buscador-vacio" role="presentation">
              Sin resultados para “{texto.trim()}”
            </li>
          )}
          {sugerencias.map((producto, i) => (
            <li
              key={producto.id}
              id={`${idLista}-${i}`}
              role="option"
              aria-selected={i === activo}
              className={i === activo ? 'buscador-opcion activa' : 'buscador-opcion'}
              // onMouseDown en vez de onClick: se dispara antes de que el campo pierda el foco
              onMouseDown={(evento) => {
                evento.preventDefault();
                irAProducto(producto.id);
              }}
              onMouseEnter={() => setActivo(i)}
            >
              <ImagenProducto src={producto.imagen} alt="" />
              <span className="buscador-nombre">{producto.nombre}</span>
              <span className="buscador-precio">{dinero(producto.precio)}</span>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
