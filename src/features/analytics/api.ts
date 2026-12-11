import { api } from "../../shared/api"
import type { Filters } from "./analytics-shared"

export type ReporteAnalitica =
  | { estado: "sin_procesar"; mensaje?: string; reporte?: unknown }
  | { estado: "listo"; meta: Record<string, unknown>; kpis: Record<string, unknown>; [k: string]: unknown }

function q(f: Filters) {
  const p = new URLSearchParams()
  if (f.sede) p.set("sede", f.sede)
  p.set("desde", f.desde)
  p.set("hasta", f.hasta)
  return p.toString()
}

export async function fetchEstado(): Promise<{ usosRestantesHoy: number; fuente: string; d02Aprobado: boolean }> {
  const r = await api("/api/v1/analitica/estado/")
  return r.json()
}

export async function fetchReporte(f: Filters): Promise<ReporteAnalitica> {
  const r = await api(`/api/v1/analitica/reporte/?${q(f)}`)
  const body = await r.json()
  if (body.estado === "sin_procesar") {
    return body.reporte ? { ...body.reporte, estado: "sin_procesar", mensaje: body.mensaje } : body
  }
  return body.estado === "listo" ? body : { ...body, estado: "listo" }
}

export async function procesarReporte(f: Filters): Promise<{
  generatedAt: string
  usosRestantesHoy: number
  fechaDatosHasta: string
  fuente: string
  reporte: ReporteAnalitica
}> {
  const r = await api("/api/v1/analitica/procesar/", {
    method: "POST",
    body: JSON.stringify({ sede: f.sede || null, desde: f.desde, hasta: f.hasta }),
    timeoutMs: 180_000,
  })
  if (!r.ok) {
    const err = await r.json().catch(() => ({}))
    throw new Error(err.mensaje || `Error ${r.status}`)
  }
  return r.json()
}

export async function limpiarCache(f: Filters) {
  const r = await api("/api/v1/analitica/limpiar/", {
    method: "POST",
    body: JSON.stringify({ sede: f.sede || null, desde: f.desde, hasta: f.hasta }),
  })
  if (!r.ok) {
    const err = await r.json().catch(() => ({}))
    throw new Error((err as { mensaje?: string }).mensaje || "No se pudo limpiar la caché.")
  }
  return r.json()
}

export async function downloadPdf(f: Filters, fileName: string) {
  const r = await api(`/api/v1/analitica/reporte.pdf/?${q(f)}`, { timeoutMs: 120_000 })
  if (!r.ok) {
    const err = await r.json().catch(() => ({}))
    throw new Error((err as { mensaje?: string }).mensaje || "No se pudo descargar el PDF.")
  }
  const blob = await r.blob()
  const head = new Uint8Array(await blob.slice(0, 4).arrayBuffer())
  const sig = String.fromCharCode(...head)
  if (sig !== "%PDF") {
    throw new Error("El servidor no devolvió un PDF válido. Procesa la analítica e intenta de nuevo.")
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = fileName
  a.rel = "noopener"
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}