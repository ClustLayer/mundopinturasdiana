import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { BarChart3, Cpu, Download, Loader2 } from "lucide-react"
import { toast } from "../features/en-desarrollo"
import { fetchEstado, fetchReporte, procesarReporte, downloadPdf, type ReporteAnalitica } from "../features/analytics/api"
import { fmtDay, parseFilters, presets, reportFileName, qs, type Filters } from "../features/analytics/analytics-shared"
import { api } from "../shared/api"

type Sede = { id_sede: number; nombre: string }

function kpiValor(v: unknown): string {
  if (v == null || typeof v !== "object") return v == null ? "—" : String(v)
  const o = v as { estado?: string; valor?: number | null; mensaje?: string }
  if (o.estado === "pendiente_etl" || o.estado === "pendiente_modulo" || o.estado === "bloqueado")
    return o.mensaje || o.estado
  if (o.valor == null) return "—"
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(o.valor)
}

export function PanelAnaliticaPage() {
  const [params, setParams] = useSearchParams()
  const f = parseFilters(params)
  const [sedes, setSedes] = useState<Sede[]>([])
  const [reporte, setReporte] = useState<ReporteAnalitica | null>(null)
  const [usos, setUsos] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)

  const cargar = useCallback(async () => {
    const [rep, est] = await Promise.all([fetchReporte(f), fetchEstado()])
    setReporte(rep)
    setUsos(est.usosRestantesHoy)
  }, [f.desde, f.hasta, f.sede])

  useEffect(() => {
    void api("/api/v1/sedes/").then(async (r) => {
      if (r.ok) {
        const b = (await r.json()) as { items?: Sede[] }
        setSedes(b.items ?? [])
      }
    })
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const aplicar = (nf: Partial<Filters>) => {
    const next = { ...f, ...nf }
    setParams(qs({ sede: next.sede, desde: next.desde, hasta: next.hasta }))
  }

  const onProcesar = async () => {
    setBusy(true)
    try {
      const res = await procesarReporte(f)
      setUsos(res.usosRestantesHoy)
      await cargar()
      toast("Analítica procesada para el rango seleccionado.")
    } catch (e) {
      toast(e instanceof Error ? e.message : "No se pudo procesar.", "error")
    } finally {
      setBusy(false)
    }
  }

  const listo = reporte && "estado" in reporte && reporte.estado === "listo"
  const sinProc = reporte && "estado" in reporte && reporte.estado === "sin_procesar"
  const kpis = listo ? (reporte.kpis as Record<string, unknown>) : null

  return (
    <div className="max-w-6xl">
      <h1 className="font-display text-3xl font-extrabold text-plum">Analítica</h1>
      <p className="mt-2 max-w-3xl text-sm text-ink/65">
        Ventas, gastos y comportamiento del negocio. Los productos artísticos se reportan en su propia sección.{" "}
        {listo && (reporte as { meta?: { leyenda?: string } }).meta?.leyenda}
      </p>

      <form
        className="mt-6 rounded-2xl border-2 border-plum/10 bg-white p-4"
        onSubmit={(e) => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          aplicar({
            sede: String(fd.get("sede") || ""),
            desde: String(fd.get("desde")),
            hasta: String(fd.get("hasta")),
          })
        }}
      >
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-bold uppercase tracking-wider text-ink/55">
            Sede
            <select name="sede" defaultValue={f.sede} className="mt-1 block min-w-44 rounded-xl border-2 border-plum/15 px-3 py-2 text-sm normal-case">
              <option value="">Todas las sedes</option>
              {sedes.map((s) => (
                <option key={s.id_sede} value={s.id_sede}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-ink/55">
            Desde
            <input type="date" name="desde" defaultValue={f.desde} className="mt-1 block rounded-xl border-2 border-plum/15 px-3 py-2 text-sm" />
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-ink/55">
            Hasta
            <input type="date" name="hasta" defaultValue={f.hasta} className="mt-1 block rounded-xl border-2 border-plum/15 px-3 py-2 text-sm" />
          </label>
          <button type="submit" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white">
            Aplicar
          </button>
          <button
            type="button"
            disabled={!listo}
            onClick={() => void downloadPdf(f, reportFileName(f.desde, f.hasta))}
            className="ml-auto inline-flex items-center gap-2 rounded-xl border-2 border-plum/20 px-4 py-2.5 text-sm font-bold text-plum disabled:opacity-40"
          >
            <Download size={16} /> Descargar PDF
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {presets().map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => aplicar({ desde: p.desde, hasta: p.hasta })}
              className="rounded-full border-2 border-plum/15 px-3 py-1 text-sm font-bold text-plum"
            >
              {p.label}
            </button>
          ))}
          <span className="ml-auto text-xs text-ink/55">
            {fmtDay(f.desde)} – {fmtDay(f.hasta)} · {f.monthly ? "desglose mensual" : "periodo"}
          </span>
        </div>
      </form>

      {sinProc && (
        <div className="mt-6 rounded-2xl border-2 border-plum/15 bg-plum-soft/40 p-5" aria-live="polite">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-3">
              <BarChart3 className="size-10 text-plum" aria-hidden />
              <div>
                <h2 className="font-display text-lg font-extrabold text-plum">Indicadores en espera de procesamiento</h2>
                <p className="mt-1 text-sm text-ink/65">
                  Ejecute el proceso para consolidar ventas, inventario y devoluciones. No ejecuta ETL; actualiza la caché del reporte.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={busy || usos === 0}
              onClick={() => void onProcesar()}
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {busy ? <Loader2 className="animate-spin" size={18} /> : <Cpu size={18} />}
              Procesar analítica {usos != null ? `(${usos} hoy)` : ""}
            </button>
          </div>
        </div>
      )}

      {listo && (
        <p className="mt-4 flex items-center gap-2 rounded-xl border border-cyan/30 bg-cyan/10 px-4 py-2 text-sm">
          <Cpu size={16} /> Analítica procesada
        </p>
      )}

      {kpis && (
        <section className="mt-8" aria-labelledby="kpi-t">
          <h2 id="kpi-t" className="font-display text-2xl font-extrabold text-plum">
            Indicadores del periodo
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Total de ventas", kpis.ventasNetas],
              ["Ticket promedio", kpis.ticketPromedio],
              ["Promedio mensual", kpis.promedioMensual],
              ["Margen", kpis.margen],
              ["Gastos", kpis.gastos],
            ].map(([l, v]) => (
              <div key={l} className="rounded-2xl border-2 border-plum/10 bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-ink/55">{l}</p>
                <p className="font-display text-2xl font-extrabold text-plum">{kpiValor(v)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {listo && (
        <section className="mt-8">
          <h2 className="font-display text-2xl font-extrabold text-plum">Sitio web</h2>
          <p className="text-sm text-ink/65">
            {(reporte as { sitio?: { estado?: string; mensaje?: string } }).sitio?.mensaje ||
              (reporte as { sitio?: { estado?: string } }).sitio?.estado ||
              "bloqueado"}
          </p>
        </section>
      )}
    </div>
  )
}