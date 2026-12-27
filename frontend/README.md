# INNOVATECH — Frontend

React + TypeScript + Vite.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # compila a dist/
npm run lint     # revisa el código con Oxlint
```

## Estructura

```
src/
├── lib/         # Funciones puras: formato, filtros, validación, carga del catálogo
├── hooks/       # useCatalogo, useDetalleCarrito, useTitulo
├── store/       # Estado global con Zustand: carrito, favoritos, avisos
├── components/  # Piezas reutilizables: Header, ProductCard, Buscador, PanelFiltros...
├── pages/       # Una por ruta: Inicio, Catalogo, DetalleProducto, Carrito, Checkout...
├── App.tsx      # Rutas
└── index.css    # Sistema de diseño (variables) y estilos compartidos
```
