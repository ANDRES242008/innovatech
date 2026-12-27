-- CreateEnum
CREATE TYPE "ProveedorPago" AS ENUM ('SIMULADO', 'STRIPE');

-- DropIndex
DROP INDEX "pedidos_usuario_id_idx";

-- AlterTable
ALTER TABLE "productos" ADD COLUMN     "resenas_promedio" DECIMAL(3,2) NOT NULL DEFAULT 0,
ADD COLUMN     "resenas_total" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "pedidos" ADD COLUMN     "cancelado_en" TIMESTAMP(3),
ADD COLUMN     "clave_idempotencia" TEXT NOT NULL,
ADD COLUMN     "entregado_en" TIMESTAMP(3),
ADD COLUMN     "enviado_en" TIMESTAMP(3),
ADD COLUMN     "expira_en" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "pagado_en" TIMESTAMP(3),
ADD COLUMN     "pago_id" TEXT,
ADD COLUMN     "proveedor" "ProveedorPago" NOT NULL DEFAULT 'SIMULADO',
ADD COLUMN     "reembolsado_en" TIMESTAMP(3),
ADD COLUMN     "referencias" TEXT,
ADD COLUMN     "sesion_pago_id" TEXT,
ADD COLUMN     "subtotal" DECIMAL(10,2) NOT NULL,
ADD COLUMN     "url_pago" TEXT;

-- AlterTable
ALTER TABLE "items_pedido" ADD COLUMN     "imagen" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "pedidos_sesion_pago_id_key" ON "pedidos"("sesion_pago_id");

-- CreateIndex
CREATE INDEX "pedidos_estado_expira_en_idx" ON "pedidos"("estado", "expira_en");

-- CreateIndex
CREATE INDEX "pedidos_pagado_en_idx" ON "pedidos"("pagado_en");

-- CreateIndex
CREATE UNIQUE INDEX "pedidos_usuario_id_clave_idempotencia_key" ON "pedidos"("usuario_id", "clave_idempotencia");

-- CreateIndex
CREATE INDEX "items_pedido_producto_id_idx" ON "items_pedido"("producto_id");

-- CreateIndex
CREATE INDEX "resenas_producto_id_idx" ON "resenas"("producto_id");

-- Reglas que Prisma no puede expresar en schema.prisma. Última defensa:
-- aunque el código tenga un error, la base de datos rechaza estos valores.
ALTER TABLE "productos" ADD CONSTRAINT "productos_stock_no_negativo" CHECK ("stock" >= 0);
ALTER TABLE "items_pedido" ADD CONSTRAINT "items_pedido_cantidad_positiva" CHECK ("cantidad" > 0);
ALTER TABLE "resenas" ADD CONSTRAINT "resenas_estrellas_validas" CHECK ("estrellas" BETWEEN 1 AND 5);
