import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { MensajeError } from './Estados';

interface Props {
  children: ReactNode;
}

interface Estado {
  fallo: boolean;
}

/**
 * Atrapa errores inesperados al dibujar una página.
 * Sin esto, un error deja toda la pantalla en blanco.
 * (Los error boundaries solo se pueden escribir como clase.)
 */
export class ErrorBoundary extends Component<Props, Estado> {
  state: Estado = { fallo: false };

  static getDerivedStateFromError(): Estado {
    return { fallo: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Error en la interfaz:', error, info.componentStack);
  }

  render() {
    if (this.state.fallo) {
      return (
        <MensajeError
          mensaje="Ocurrió un error inesperado en esta página."
          onReintentar={() => window.location.reload()}
        />
      );
    }
    return this.props.children;
  }
}
