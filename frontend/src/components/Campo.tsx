import { useId } from 'react';
import type { InputHTMLAttributes } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  etiqueta: string;
  error?: string;
  ayuda?: string;
}

/** Campo de formulario: etiqueta + input + ayuda + mensaje de error, enlazados para accesibilidad. */
export function Campo({ etiqueta, error, ayuda, ...atributos }: Props) {
  const id = useId();
  const descripcion = [ayuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(' ');

  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={descripcion || undefined}
        {...atributos}
      />
      {ayuda && (
        <p id={`${id}-ayuda`} className="pequeno">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="campo-error">
          {error}
        </p>
      )}
    </div>
  );
}
