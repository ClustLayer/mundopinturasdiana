import type { CuadreCaja } from "./types"

function num(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

/** Normaliza respuesta de /reporte/cuadre (plana o legado con `reporte`). */
export function parseCuadre(raw: unknown): CuadreCaja {
  const d = (raw ?? {}) as Record<string, unknown>
  if (d.reporte && typeof d.reporte === "object") {
    const r = d.reporte as Record<string, unknown>
    return {
      fecha: String(r.fecha ?? ""),
      id_sede: num(r.id_sede),
      sede: "",
      estado_jornada: String(r.estado ?? "ABIERTO"),
      cerrado: String(r.estado) === "CERRADO",
      base_inicial: num(r.base_inicial),
      ventas_efectivo: num(r.total_ventas),
      ventas_transferencia: 0,
      ventas_tarjeta: 0,
      adiciones: num(r.base_adicional),
      gastos: num(r.total_gastos),
      ahorros: num(r.total_ahorros),
      transferencias: num(r.total_transferencias),
      entrega: num(r.total_entregas),
      entrega_nota: "",
      efectivo_esperado: num(r.efectivo_esperado),
      ventas_registrada: r.venta_registrada != null,
      cantidad_ventas: 0,
      version_fila: num(r.version_fila),
      id_reporte_diario: num(r.id_reporte_diario),
    }
  }
  return {
    fecha: String(d.fecha ?? ""),
    id_sede: num(d.id_sede),
    sede: String(d.sede ?? ""),
    estado_jornada: String(d.estado_jornada ?? d.estado ?? "ABIERTO"),
    cerrado: Boolean(d.cerrado ?? d.estado_jornada === "CERRADO"),
    base_inicial: num(d.base_inicial),
    ventas_efectivo: num(d.ventas_efectivo),
    ventas_transferencia: num(d.ventas_transferencia),
    ventas_tarjeta: num(d.ventas_tarjeta),
    adiciones: num(d.adiciones),
    gastos: num(d.gastos),
    ahorros: num(d.ahorros),
    transferencias: num(d.transferencias),
    entrega: num(d.entrega),
    entrega_nota: String(d.entrega_nota ?? ""),
    efectivo_esperado: num(d.efectivo_esperado),
    ventas_registrada: Boolean(d.ventas_registrada),
    cantidad_ventas: num(d.cantidad_ventas),
    version_fila: num(d.version_fila),
    id_reporte_diario: num(d.id_reporte_diario),
  }
}