import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Campo } from '../components/Campo';
import { Cargando, MensajeError, Vacio } from '../components/Estados';
import { PasosCompra } from '../components/Pedido';
import { useDetalleCarrito } from '../hooks/useDetalleCarrito';
import { useRecurso } from '../hooks/useRecurso';
import { useTitulo } from '../hooks/useTitulo';
import { ErrorApi, api, mensajeDe } from '../lib/api';
import { refrescarCatalogo } from '../lib/catalogo';
import { CAMPOS_ENTREGA, DEPARTAMENTOS, costoDeEnvio, validar } from '../lib/checkout';
import type { DatosEntrega, ErroresEntrega } from '../lib/checkout';
import { dinero, redondear } from '../lib/formato';
import { irAPagar } from '../lib/pago';
import { useSesion } from '../store/sesion';
import type { Direccion, InfoEnvios, Pedido, Usuario } from '../types';
import './Cuenta.css';
import './Checkout.css';

interface RespuestaPedido {
  pedido: Pedido;
  urlPago: string | null;
}

interface PropsFormulario {
  usuario: Usuario;
  envios: InfoEnvios;
  direcciones: Direccion[];
}

function Formulario({ usuario, envios, direcciones }: PropsFormulario) {
  const { lineas, total: subtotal, hayProblemas } = useDetalleCarrito();
  const navegar = useNavigate();

  // Empieza con los datos de la cuenta y la dirección predeterminada (el servidor la envía primero)
  const [datos, setDatos] = useState<DatosEntrega>(() => ({
    nombre: usuario.nombre,
    telefono: usuario.telefono ?? '',
    departamento: direcciones[0]?.departamento ?? '',
    direccion: direcciones[0]?.direccion ?? '',
    referencias: direcciones[0]?.referencias ?? '',
  }));
  const [errores, setErrores] = useState<ErroresEntrega>({});
  const [fallo, setFallo] = useState<{ mensaje: string; detalles: string[] } | null>(null);
  const [enviando, setEnviando] = useState(false);

  // Clave de idempotencia: el mismo formulario enviado dos veces (doble clic,
  // conexión que se corta) usa la misma clave y el servidor crea UN pedido.
  // Si cambian los datos, es otra compra y se genera otra clave.
  const intento = useRef({ contenido: '', clave: '' });

  const { gratisDesde, tasaIva, proveedorPago } = envios;
  const envio = costoDeEnvio(envios, datos.departamento, subtotal);
  const total = redondear(subtotal + (envio ?? 0));
  const iva = total - total / (1 + tasaIva);

  function cambiar(campo: keyof DatosEntrega, valor: string) {
    setDatos((actual) => ({ ...actual, [campo]: valor }));
    // Al corregir un campo, su error desaparece
    if (errores[campo]) setErrores((actual) => ({ ...actual, [campo]: undefined }));
  }

  function usarDireccion(idDireccion: string) {
    const elegida = direcciones.find((d) => d.id === Number(idDireccion));
    if (!elegida) return;
    const { departamento, direccion, referencias } = elegida;
    setDatos((actual) => ({ ...actual, departamento, direccion, referencias: referencias ?? '' }));
    setErrores({});
  }

  async function crearPedido(): Promise<RespuestaPedido> {
    const cuerpo = {
      ...datos,
      // Solo id y cantidad: el precio lo pone el servidor
      items: lineas.map((linea) => ({ id: linea.id, cantidad: linea.cantidad })),
      totalEsperado: total,
    };
    const contenido = JSON.stringify(cuerpo);
    if (intento.current.contenido !== contenido) {
      intento.current = { contenido, clave: crypto.randomUUID() };
    }
    const enviar = () =>
      api<RespuestaPedido>('/pedidos', {
        metodo: 'POST',
        cuerpo: { ...cuerpo, claveIdempotencia: intento.current.clave },
      });

    const respuesta = await enviar();
    if (respuesta.pedido.estado !== 'CANCELADO') return respuesta;
    // Esa clave pertenece a un intento anterior ya cancelado: se empieza de nuevo
    intento.current.clave = crypto.randomUUID();
    return enviar();
  }

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando) return;
    const formulario = evento.currentTarget;

    const encontrados = validar(datos);
    setErrores(encontrados);
    const primerCampo = Object.keys(encontrados)[0];
    if (primerCampo) {
      // Lleva el foco al primer campo con error
      formulario.querySelector<HTMLElement>(`[name="${primerCampo}"]`)?.focus();
      return;
    }

    setEnviando(true);
    setFallo(null);
    try {
      const { pedido, urlPago } = await crearPedido();
      if (urlPago) await irAPagar(urlPago, navegar);
      else navegar(`/pedidos/${pedido.id}`);
    } catch (problema) {
      const detalles = problema instanceof ErrorApi ? problema.detalles : {};
      setErrores(detalles);
      setFallo({
        mensaje: mensajeDe(problema),
        // Los detalles de campos ya se muestran junto a cada campo
        detalles: Object.entries(detalles).flatMap(([clave, texto]) => (CAMPOS_ENTREGA.has(clave) ? [] : [texto])),
      });
      setEnviando(false);
      // 409: cambió un precio o el stock; se traen los datos nuevos
      if (problema instanceof ErrorApi && problema.estado === 409) void refrescarCatalogo();
    }
  }

  return (
    <div className="contenedor checkout">
      <PasosCompra actual={2} />
      <h1 className="titulo">Finalizar compra</h1>

      <div className="checkout-aviso" role="note">
        <strong>Proyecto demostrativo.</strong> No hay cobros ni envíos reales. No escribas datos
        personales verdaderos.
        {proveedorPago === 'STRIPE' && (
          <p>
            Tarjeta de prueba: <strong>4242 4242 4242 4242</strong>, cualquier fecha futura y cualquier CVC.
          </p>
        )}
      </div>

      <div className="checkout-cuerpo">
        <form className="checkout-formulario" onSubmit={alEnviar} noValidate>
          <h2 className="subtitulo">Datos de entrega</h2>

          {fallo && (
            <div className="acceso-error" role="alert">
              <p>{fallo.mensaje}</p>
              {fallo.detalles.map((detalle) => (
                <p key={detalle}>{detalle}</p>
              ))}
            </div>
          )}

          {direcciones.length > 1 && (
            <div className="campo">
              <label htmlFor="guardada">Usar una dirección guardada</label>
              <select id="guardada" defaultValue="" onChange={(evento) => usarDireccion(evento.target.value)}>
                <option value="">Selecciona…</option>
                {direcciones.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.etiqueta}: {d.direccion}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Campo
            etiqueta="Nombre completo"
            name="nombre"
            autoComplete="name"
            value={datos.nombre}
            error={errores.nombre}
            onChange={(evento) => cambiar('nombre', evento.target.value)}
          />
          <Campo
            etiqueta="Teléfono"
            name="telefono"
            type="tel"
            autoComplete="tel"
            placeholder="7123-4567"
            value={datos.telefono}
            error={errores.telefono}
            onChange={(evento) => cambiar('telefono', evento.target.value)}
          />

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

          <Campo
            etiqueta="Dirección"
            name="direccion"
            autoComplete="street-address"
            value={datos.direccion}
            error={errores.direccion}
            onChange={(evento) => cambiar('direccion', evento.target.value)}
          />
          <Campo
            etiqueta="Referencias (opcional)"
            name="referencias"
            maxLength={200}
            value={datos.referencias}
            error={errores.referencias}
            onChange={(evento) => cambiar('referencias', evento.target.value)}
          />

          {hayProblemas && (
            <p className="campo-error" role="alert">
              Hay productos sin existencias suficientes. <Link to="/carrito">Revisar carrito</Link>
            </p>
          )}
          <button type="submit" className="boton boton-primario" disabled={enviando || hayProblemas}>
            {enviando ? 'Creando pedido…' : `Continuar al pago · ${dinero(total)}`}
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
                  {linea.problema && <span className="campo-error"> {linea.problema}</span>}
                </span>
                <span>{dinero(linea.subtotal)}</span>
              </li>
            ))}
          </ul>
          <dl aria-live="polite">
            <div>
              <dt>Subtotal</dt>
              <dd>{dinero(subtotal)}</dd>
            </div>
            <div>
              <dt>Envío</dt>
              <dd>{envio === null ? 'Elige departamento' : envio === 0 ? 'Gratis' : dinero(envio)}</dd>
            </div>
            <div className="resumen-total">
              <dt>Total</dt>
              <dd>{dinero(total)}</dd>
            </div>
          </dl>
          <p className="pequeno">
            Incluye {dinero(iva)} de IVA (13%). Envío gratis desde {dinero(gratisDesde)}.
          </p>
          <Link to="/carrito" className="boton boton-secundario">
            Editar carrito
          </Link>
        </aside>
      </div>
    </div>
  );
}

export default function Checkout() {
  useTitulo('Finalizar compra');
  const { lineas, cargando, error, reintentar } = useDetalleCarrito();
  const usuario = useSesion((estado) => estado.usuario);
  const envios = useRecurso<InfoEnvios>('/envios');
  const direcciones = useRecurso<Direccion[]>('/perfil/direcciones');

  if (cargando || envios.cargando || direcciones.cargando) return <Cargando />;
  if (error) return <MensajeError mensaje={error} onReintentar={reintentar} />;
  if (!envios.datos) return <MensajeError mensaje={envios.error ?? ''} onReintentar={envios.recargar} />;
  if (!usuario) return null; // RutaProtegida ya lo garantiza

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

  // Si las direcciones no cargan se puede comprar igual, escribiéndola a mano
  return <Formulario usuario={usuario} envios={envios.datos} direcciones={direcciones.datos ?? []} />;
}
