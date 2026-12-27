import { Suspense, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Avisos } from './Avisos';
import { ErrorBoundary } from './ErrorBoundary';
import { Cargando } from './Estados';
import { Footer } from './Footer';
import { Header } from './Header';

/** Estructura común de todas las páginas. <Outlet /> es donde va la página actual. */
export function Layout() {
  const { pathname } = useLocation();
  const principal = useRef<HTMLElement>(null);
  const primeraVez = useRef(true);

  // Al cambiar de página: volver arriba y mover el foco al contenido (accesibilidad)
  useEffect(() => {
    if (primeraVez.current) {
      primeraVez.current = false;
      return;
    }
    window.scrollTo(0, 0);
    principal.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <a className="saltar" href="#contenido">
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido" ref={principal} tabIndex={-1}>
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<Cargando />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <Avisos />
    </>
  );
}
