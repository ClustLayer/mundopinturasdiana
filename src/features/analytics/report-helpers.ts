/** Adapta el reporte API (etiqueta/valor) a formatos de gráficos demo (k/v). */

export type BarKV = { k: string; v: number }

export type SeriePeriodo = { etiqueta: string; valor: number; evento?: boolean }

export function toKV(items: { etiqueta: string; valor: number }[] | undefined): BarKV[] {
  return (items ?? []).map((i) => ({ k: i.etiqueta, v: Number(i.valor) || 0 }))
}

export function labelsFromSeries(series: SeriePeriodo[] | undefined): string[] {
  return (series ?? []).map((s) => s.etiqueta)
}

export function valuesFromSeries(series: SeriePeriodo[] | undefined): number[] {
  return (series ?? []).map((s) => Number(s.valor) || 0)
}

export function flagsFromSeries(series: SeriePeriodo[] | undefined): boolean[] {
  return (series ?? []).map((s) => Boolean(s.evento))
}

type KpiCell = { valor?: number | null; porcentaje?: number | null; estado?: string; mensaje?: string }

export function kpiMoney(v: unknown): string {
  if (v == null || typeof v !== "object") return v == null ? "—" : String(v)
  const o = v as KpiCell
  if (o.estado && o.estado !== "disponible") return o.mensaje || o.estado
  if (o.valor == null && o.estado === "disponible") return "$ 0"
  if (o.valor == null) return "—"
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(o.valor)
}

export function kpiPct(v: unknown): string {
  if (v == null || typeof v !== "object") return "—"
  const o = v as KpiCell
  if (o.estado && o.estado !== "disponible") return o.mensaje || o.estado
  const p = o.porcentaje ?? o.valor
  if (p == null && o.estado === "disponible") return "0,0%"
  if (p == null) return "—"
  return `${Number(p).toFixed(1).replace(".", ",")}%`
}

export function kpiNum(v: unknown): string {
  if (v == null || typeof v !== "object") return v == null ? "—" : String(v)
  const o = v as KpiCell
  if (o.estado && o.estado !== "disponible") return o.mensaje || o.estado
  if (o.valor == null) return "—"
  return new Intl.NumberFormat("es-CO").format(Math.round(o.valor))
}

export function sitioNum(v: unknown): string {
  if (v == null) return "—"
  return new Intl.NumberFormat("es-CO").format(Math.round(Number(v)))
}