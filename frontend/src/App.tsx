import { lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { RutaProtegida } from './components/RutaProtegida';
import NoEncontrado from './pages/NoEncontrado';

// lazy: cada página se descarga solo cuando el usuario la visita
const Inicio = lazy(() => import('./pages/Inicio'));
const Catalogo = lazy(() => import('./pages/Catalogo'));
const DetalleProducto = lazy(() => import('./pages/DetalleProducto'));
const Carrito = lazy(() => import('./pages/Carrito'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Favoritos = lazy(() => import('./pages/Favoritos'));
const IniciarSesion = lazy(() => import('./pages/IniciarSesion'));
const Registro = lazy(() => import('./pages/Registro'));
const Cuenta = lazy(() => import('./pages/Cuenta'));
const Pedidos = lazy(() => import('./pages/Pedidos'));
const PedidoDetalle = lazy(() => import('./pages/PedidoDetalle'));
const PagoSimulado = lazy(() => import('./pages/PagoSimulado'));
// El panel va en archivos aparte: un cliente normal nunca los descarga
const Admin = lazy(() => import('./pages/admin/Admin'));
const Resumen = lazy(() => import('./pages/admin/Resumen'));
const PedidosAdmin = lazy(() => import('./pages/admin/PedidosAdmin'));
const PedidoAdmin = lazy(() => import('./pages/admin/PedidoAdmin'));
const ProductosAdmin = lazy(() => import('./pages/admin/ProductosAdmin'));
const FormularioProducto = lazy(() => import('./pages/admin/FormularioProducto'));

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          <Route path="productos" element={<Catalogo />} />
          <Route path="categoria/:categoriaId" element={<Catalogo />} />
          <Route path="producto/:id" element={<DetalleProducto />} />
          <Route path="carrito" element={<Carrito />} />
          <Route path="favoritos" element={<Favoritos />} />
          <Route path="iniciar-sesion" element={<IniciarSesion />} />
          <Route path="registro" element={<Registro />} />
          {/* Rutas que exigen sesión */}
          <Route element={<RutaProtegida />}>
            <Route path="cuenta" element={<Cuenta />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="pedidos" element={<Pedidos />} />
            <Route path="pedidos/:id" element={<PedidoDetalle />} />
            <Route path="pago-simulado/:id" element={<PagoSimulado />} />
          </Route>
          {/* Rutas que exigen rol de administrador */}
          <Route element={<RutaProtegida soloAdmin />}>
            <Route path="admin" element={<Admin />}>
              <Route index element={<Resumen />} />
              <Route path="pedidos" element={<PedidosAdmin />} />
              <Route path="pedidos/:id" element={<PedidoAdmin />} />
              <Route path="productos" element={<ProductosAdmin />} />
              <Route path="productos/nuevo" element={<FormularioProducto />} />
              <Route path="productos/:id" element={<FormularioProducto />} />
            </Route>
          </Route>
          <Route path="*" element={<NoEncontrado />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
