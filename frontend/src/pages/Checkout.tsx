import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';
import { Cargando, MensajeError, Vacio } from '../components/Estados';
import { useDetalleCarrito } from '../hooks/useDetalleCarrito';
import { useTitulo } from '../hooks/useTitulo';
import { DATOS_VACIOS, DEPARTAMENTOS, validar } from '../lib/checkout';
import type { DatosEntrega, ErroresEntrega } from '../lib/checkout';
import { dinero } from '../lib/formato';
import { useCarrito } from '../store/carrito';
import './Checkout.css';

export default function Checkout() {
  useTitulo('Finalizar compra');
  const { lineas, total, iva, cargando, error, reintentar } = useDetalleCarrito();
  const vaciar = useCarrito((estado) => estado.vaciar);

  const [datos, setDatos] = useState<DatosEntrega>(DATOS_VACIOS);
  const [errores, setErrores] = useState<ErroresEntrega>({});
  const [pedido, setPedido] = useState<{ numero: string; total: number; correo: string } | null>(null);

  function cambiar(campo: keyof DatosEntrega, valor: string) {
    setDatos((actual) => ({ ...actual, [campo]: valor }));
    // Al corregir un campo, su error desaparece
    if (errores[campo]) setErrores((actual) => ({ ...actual, [campo]: undefined }));
  }

  function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const encontrados = validar(datos);
    setErrores(encontrados);

    const primerCampo = Object.keys(encontrados)[0];
    if (primerCampo) {
      // Lleva el foco al primer campo con error
      evento.currentTarget.querySelector<HTMLElement>(`[name="${primerCampo}"]`)?.focus();
      return;
    }

    const numero = `INV-${Date.now().toString(36).toUpperCase()}`;
    setPedido({ numero, total, correo: datos.correo.trim() });
    vaciar();
  }

  if (pedido) {
    return (
      <div className="contenedor">
        <div className="estado checkout-exito" role="status">
          <p className="titulo">¡Pedido simulado con éxito!</p>
          <p>
            Número de pedido: <strong>{pedido.numero}</strong>
          </p>
          <p>Total: {dinero(pedido.total)}</p>
          <p className="pequeno">
            Esto es una demostración. No se realizó ningún cargo ni se envió correo a {pedido.correo}.
          </p>
          <Link to="/" className="boton boton-primario">
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  if (cargando) return <Cargando />;
  if (error) return <MensajeError mensaje={error} onReintentar={reintentar} />;

  if (lineas.length === 0) {
    return (
      <div className="contenedor">
        <Vacio titulo="No hay productos para pagar">
          <Link to="/productos" className="boton boton-primario">
            Ver productos
          </Link>
        </Vacio>
      </div>
    );
  }

  // Dibuja un campo de texto con su etiqueta y su mensaje de error
  const campo = (nombre: keyof DatosEntrega, etiqueta: string, tipo = 'text', autoComplete = 'off') => (
    <div className="campo">
      <label htmlFor={nombre}>{etiqueta}</label>
      <input
        id={nombre}
        name={nombre}
        type={tipo}
        autoComplete={autoComplete}
        value={datos[nombre]}
        onChange={(evento) => cambiar(nombre, evento.target.value)}
        aria-invalid={errores[nombre] ? true : undefined}
        aria-describedby={errores[nombre] ? `${nombre}-error` : undefined}
      />
      {errores[nombre] && (
        <p id={`${nombre}-error`} className="campo-error">
          {errores[nombre]}
        </p>
      )}
    </div>
  );

  return (
    <div className="contenedor checkout">
      <h1 className="titulo">Finalizar compra</h1>

      <p className="checkout-aviso" role="note">
        <strong>Proyecto demostrativo.</strong> No se procesan pagos reales ni se solicitan datos
        bancarios.
      </p>

      <div className="checkout-cuerpo">
        <form className="checkout-formulario" onSubmit={alEnviar} noValidate>
          <h2 className="subtitulo">Datos de entrega</h2>
          {campo('nombre', 'Nombre completo', 'text', 'name')}
          {campo('correo', 'Correo electrónico', 'email', 'email')}
          {campo('telefono', 'Teléfono', 'tel', 'tel')}

          <div className="campo">
            <label htmlFor="departamento">Departamento</label>
            <select
              id="departamento"
              name="departamento"
              value={datos.departamento}
              onChange={(evento) => cambiar('departamento', evento.target.value)}
              aria-invalid={errores.departamento ? true : undefined}
              aria-describedby={errores.departamento ? 'departamento-error' : undefined}
            >
              <option value="">Selecciona…</option>
              {DEPARTAMENTOS.map((departamento) => (
                <option key={departamento}>{departamento}</option>
              ))}
            </select>
            {errores.departamento && (
              <p id="departamento-error" className="campo-error">
                {errores.departamento}
              </p>
            )}
          </div>

          {campo('direccion', 'Dirección', 'text', 'street-address')}

          <button type="submit" className="boton boton-primario">
            Confirmar pedido (demo)
          </button>
        </form>

        <aside className="resumen" aria-labelledby="resumen-pedido">
          <h2 id="resumen-pedido" className="subtitulo">
            Tu pedido
          </h2>
          <ul className="checkout-lineas">
            {lineas.map((linea) => (
              <li key={linea.id}>
                <span>
                  {linea.cantidad} × {linea.producto.nombre}
                </span>
                <span>{dinero(linea.subtotal)}</span>
              </li>
            ))}
          </ul>
          <dl>
            <div>
              <dt>Envío</dt>
              <dd>Gratis</dd>
            </div>
            <div className="resumen-total">
              <dt>Total</dt>
              <dd>{dinero(total)}</dd>
            </div>
          </dl>
          <p className="pequeno">Incluye {dinero(iva)} de IVA (13%).</p>
          <Link to="/carrito" className="boton boton-secundario">
            Editar carrito
          </Link>
        </aside>
      </div>
    </div>
  );
}
