/** Error con código HTTP. El manejador central lo convierte en respuesta JSON. */
export class ErrorHttp extends Error {
  estado: number;
  detalles?: Record<string, string>;

  constructor(estado: number, mensaje: string, detalles?: Record<string, string>) {
    super(mensaje);
    this.name = 'ErrorHttp';
    this.estado = estado;
    this.detalles = detalles;
  }
}

export const noEncontrado = (cosa: string) => new ErrorHttp(404, `${cosa} no existe.`);
export const noAutenticado = () => new ErrorHttp(401, 'Debes iniciar sesión.');
