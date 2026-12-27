import { Router } from 'express';
import { TASA_IVA, aDolares } from '../lib/dinero';
import { ENVIO_GRATIS_DESDE, listaDeTarifas } from '../lib/envio';
import { PROVEEDOR_ACTIVO } from '../lib/pagos';

export const rutasEnvios = Router();

// GET /api/envios — tarifas por departamento y datos que necesita el checkout
rutasEnvios.get('/', (_req, res) => {
  res.json({
    tarifas: listaDeTarifas().map(({ nombre, centavos }) => ({
      departamento: nombre,
      costo: aDolares(centavos),
    })),
    gratisDesde: aDolares(ENVIO_GRATIS_DESDE),
    tasaIva: TASA_IVA,
    proveedorPago: PROVEEDOR_ACTIVO,
  });
});
