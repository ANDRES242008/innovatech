import { useState } from 'react';

interface Props {
  src: string;
  alt: string;
  /** false para la imagen principal de una página: se carga de inmediato */
  diferida?: boolean;
}

/** Imagen de producto con respaldo si el archivo no existe. */
export function ImagenProducto({ src, alt, diferida = true }: Props) {
  const [fallo, setFallo] = useState(false);

  if (fallo || !src) {
    return (
      <div className="imagen-respaldo" role={alt ? 'img' : undefined} aria-label={alt || undefined}>
        Sin imagen
      </div>
    );
  }

  return (
    <img
      className="imagen-producto"
      src={src}
      alt={alt}
      loading={diferida ? 'lazy' : 'eager'}
      decoding="async"
      onError={() => setFallo(true)}
    />
  );
}
