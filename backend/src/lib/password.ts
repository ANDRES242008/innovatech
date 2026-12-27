import bcrypt from 'bcryptjs';

const COSTO = 11; // cada +1 duplica el tiempo de cálculo (también para un atacante)

// Hash de relleno: cuando el correo no existe se compara contra esto, para que
// la respuesta tarde lo mismo y no revele qué correos están registrados.
const HASH_DE_RELLENO = bcrypt.hashSync('contraseña-de-relleno', COSTO);

/** Nunca se guarda la contraseña: se guarda su hash, que no se puede revertir. */
export function hashear(password: string): Promise<string> {
  return bcrypt.hash(password, COSTO);
}

export function verificar(password: string, hash: string | undefined): Promise<boolean> {
  return bcrypt.compare(password, hash ?? HASH_DE_RELLENO);
}
