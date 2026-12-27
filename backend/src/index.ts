import { app } from './app';
import { config } from './config';
import { prisma } from './db';
import { liberarVencidos } from './lib/pedidos';

const servidor = app.listen(config.PORT, () => {
  console.log(`API escuchando en http://localhost:${config.PORT}`);
  console.log(`Documentación en http://localhost:${config.PORT}/api/docs`);
});

// Tarea periódica: cancela los pedidos sin pagar y devuelve su stock
const CADA_5_MINUTOS = 5 * 60 * 1000;
const revisarVencidos = () =>
  liberarVencidos().catch((error: unknown) => console.error('Error al liberar pedidos vencidos:', error));
void revisarVencidos();
setInterval(revisarVencidos, CADA_5_MINUTOS).unref();

// Cierre ordenado: terminar las peticiones en curso y soltar la base de datos
function cerrar(senal: string) {
  console.log(`${senal} recibido, cerrando…`);
  servidor.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGTERM', () => cerrar('SIGTERM'));
process.on('SIGINT', () => cerrar('SIGINT'));
