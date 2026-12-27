import { lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';

// lazy: cada página se descarga solo cuando el usuario la visita
const Inicio = lazy(() => import('./pages/Inicio'));
const Catalogo = lazy(() => import('./pages/Catalogo'));
const DetalleProducto = lazy(() => import('./pages/DetalleProducto'));
const Carrito = lazy(() => import('./pages/Carrito'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Favoritos = lazy(() => import('./pages/Favoritos'));
const NoEncontrado = lazy(() => import('./pages/NoEncontrado'));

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
          <Route path="checkout" element={<Checkout />} />
          <Route path="favoritos" element={<Favoritos />} />
          <Route path="*" element={<NoEncontrado />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
