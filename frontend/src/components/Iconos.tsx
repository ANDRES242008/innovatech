import type { ReactNode } from 'react';

function Icono({ children, relleno = false }: { children: ReactNode; relleno?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill={relleno ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const IconoCarrito = () => (
  <Icono>
    <circle cx="9" cy="20" r="1.5" />
    <circle cx="18" cy="20" r="1.5" />
    <path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.6L21 7H6" />
  </Icono>
);

export const IconoCorazon = ({ relleno = false }: { relleno?: boolean }) => (
  <Icono relleno={relleno}>
    <path d="M12 21s-7.5-4.6-9.5-9.2C1 8.3 3 5 6.5 5c2 0 3.5 1 5.5 3 2-2 3.5-3 5.5-3C21 5 23 8.3 21.5 11.8 19.5 16.4 12 21 12 21z" />
  </Icono>
);

export const IconoBuscar = () => (
  <Icono>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Icono>
);

export const IconoBasura = () => (
  <Icono>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
  </Icono>
);

export const IconoUsuario = () => (
  <Icono>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
  </Icono>
);

export const IconoPanel = () => (
  <Icono>
    <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />
  </Icono>
);

export const IconoEstrella = ({ relleno = false }: { relleno?: boolean }) => (
  <Icono relleno={relleno}>
    <path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z" />
  </Icono>
);
