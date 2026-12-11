import { startTransition, useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { BarChart3, Cpu, Download, Eraser, Loader2 } from "lucide-react"
import { toast } from "../features/en-desarrollo"
import { fetchEstado, limpiarCache, procesarReporte, downloadPdf, type ReporteAnalitica } from "../features/analytics/api"
import { fmtDay, parseFilters, presets, reportFileName, filtersToParams } from "../features/analytics/analytics-shared"
import {
  flagsFromSeries,
  kpiNum,
  labelsFromSeries,
  sitioNum,
  toKV,
  valuesFromSeries,
  type SeriePeriodo,
} from "../features/analytics/report-helpers"
import { api } from "../shared/api"
import { C, ChartCard, ChangeBars, Donut, HBars, NoData, VBars, cop, num } from "../components/panel/analytics/charts"
import { KpiGrid, MonthTable, Section, Stat } from "../components/panel/analytics/parts"

type Sede = { id_sede: number; nombre: string }

type ReporteListo = ReporteAnalitica & {
  estado: "listo"
  meta: { generatedAt?: string | null; leyenda?: string; modo?: string }
  kpis: Record<string, unknown>
  tablaMensual?: Record<string, unknown>[]
  graficos?: Record<string, unknown>
  sitio?: Record<string, unknown>
  inventario?: Record<string, unknown>
  devoluciones?: Record<string, unknown>
  artisticos?: Record<string, unknown>
  tipos_excluidos_venta?: {
    id_tipo_producto: number
    referencia: string
    titulo: string
    valor: number
    unidades: number
    facturas: number
    porMes: { etiqueta: string; valor?: number; unidades?: number }[]
    top: { etiqueta: string; valor: number }[]
    bottom: { etiqueta: string; valor: number }[]
  }[]
  eventos?: { nombre?: string; titulo?: string }[]
  buckets?: { etiqueta?: string; eventos?: string[] }[]
}

function asListo(r: ReporteAnalitica | null): ReporteListo | null {
  if (!r || !("estado" in r) || r.estado !== "listo") return null
  return r as ReporteListo
}

const CUOTA_ILIMITADA = 999_000

export function PanelAnaliticaPage() {
  const [params, setParams] = useSearchParams()
  const f = parseFilters(params)
  const [draft, setDraft] = useState(f)
  const [sedes, setSedes] = useState<Sede[]>([])
  /** Reporte mostrado: solo se llena tras Procesar (no consultas OLTP al cambiar filtros). */
  const [reporte, setReporte] = useState<ReporteAnalitica | null>(null)
  const [usos, setUsos] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [pdfBusy, setPdfBusy] = useState(false)

  useEffect(() => {
    startTransition(() => {
      setDraft(parseFilters(params))
      setReporte(null)
    })
  }, [params])

  useEffect(() => {
    void api("/api/v1/sedes/").then(async (r) => {
      if (!r.ok) return
      const b = await r.json()
      if (Array.isArray(b)) setSedes(b as Sede[])
      else if (b && typeof b === "object" && Array.isArray((b as { items?: Sede[] }).items))
        setSedes((b as { items: Sede[] }).items)
    })
    void fetchEstado().then((est) => setUsos(est.usosRestantesHoy))
  }, [])

  const aplicarFiltros = () => {
    setParams(filtersToParams(draft), { replace: true })
  }

  const aplicarAtajo = (desde: string, hasta: string) => {
    const next = { ...draft, desde, hasta }
    setDraft(next)
    setParams(filtersToParams(next), { replace: true })
  }

  const onLimpiar = async () => {
    setBusy(true)
    try {
      const filtros = parseFilters(filtersToParams(draft))
      await limpiarCache(filtros)
      setReporte(null)
      toast("Resultado borrado. Puede procesar de nuevo con los mismos filtros.")
    } catch (e) {
      toast(e instanceof Error ? e.message : "No se pudo limpiar.", "error")
    } finally {
      setBusy(false)
    }
  }

  const onProcesar = async () => {
    setBusy(true)
    try {
      setParams(filtersToParams(draft), { replace: true })
      const filtros = parseFilters(filtersToParams(draft))
      const res = await procesarReporte(filtros)
      setUsos(res.usosRestantesHoy)
      setReporte(res.reporte)
      toast("Analítica procesada para el rango seleccionado.")
    } catch (e) {
      toast(e instanceof Error ? e.message : "No se pudo procesar.", "error")
    } finally {
      setBusy(false)
    }
  }

  const cuotaFinita = usos != null && usos < CUOTA_ILIMITADA
  const listo = asListo(reporte)
  const sinProc = !listo
  const atajoActivo = presets().find((p) => p.desde === f.desde && p.hasta === f.hasta)?.id
  const ventasSerie = listo?.graficos?.ventasPorPeriodo as SeriePeriodo[] | undefined
  const gastosSerie = listo?.graficos?.gastosPorPeriodo as SeriePeriodo[] | undefined
  const cambioPctSerie = listo?.graficos?.cambioPct as
    | { etiqueta: string; ventasPct?: number | null; gastosPct?: number | null; evento?: boolean }[]
    | undefined
  const labels = labelsFromSeries(ventasSerie)
  const flags = flagsFromSeries(ventasSerie)
  const per = f.monthly ? "mes" : "periodo"
  const cambioRows = (cambioPctSerie ?? []).map((r) => ({
    label: r.etiqueta,
    ventas: r.ventasPct ?? null,
    gastos: r.gastosPct ?? null,
    flag: Boolean(r.evento),
  }))

  const inv = listo?.inventario ?? {}
  const dev = listo?.devoluciones ?? {}
  const art = listo?.artisticos ?? {}
  const tiposExcl = listo?.tipos_excluidos_venta ?? []
  const sitio = listo?.sitio ?? {}
  const sitioBloqueado = sitio.estado === "bloqueado" || sitio.estado === "no_disponible"

  const tablaRows = (listo?.tablaMensual ?? []) as Parameters<typeof MonthTable>[0]["rows"]
  const graficos = listo?.graficos ?? {}
  const miniCats = (graficos.miniCategorias as { categoria: string; unidades?: number; items?: { etiqueta: string; valor: number }[] }[]) ?? []

  const onPdf = async () => {
    if (!listo) {
      toast("Procesa la analítica antes de descargar el PDF.", "error")
      return
    }
    setPdfBusy(true)
    try {
      await downloadPdf(f, reportFileName(f.desde, f.hasta))
      toast("PDF descargado.")
    } catch (e) {
      toast(e instanceof Error ? e.message : "No se pudo descargar el PDF.", "error")
    } finally {
      setPdfBusy(false)
    }
  }

  return (
    <div className="w-full max-w-[min(100%,96rem)]">
      <h1 className="font-display text-3xl font-extrabold text-plum">Analítica</h1>
      <p className="mt-2 max-w-3xl text-sm text-ink/65">
        Ventas, gastos y comportamiento del negocio. Los productos artísticos se reportan en su propia sección.{" "}
        {listo?.meta?.leyenda}
      </p>

      <form
        className="mt-6 rounded-2xl border-2 border-plum/10 bg-white p-4"
        onSubmit={(e) => {
          e.preventDefault()
          aplicarFiltros()
        }}
      >
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-bold uppercase tracking-wider text-ink/55">
            Sede
            <select
              name="sede"
              value={draft.sede}
              onChange={(e) => setDraft((d) => ({ ...d, sede: e.target.value }))}
              className="mt-1 block min-w-44 rounded-xl border-2 border-plum/15 px-3 py-2 text-sm normal-case"
            >
              <option value="">Todas las sedes</option>
              {sedes.map((s) => (
                <option key={s.id_sede} value={String(s.id_sede)}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-ink/55">
            Desde
            <input
              type="date"
              name="desde"
              value={draft.desde}
              onChange={(e) => setDraft((d) => ({ ...d, desde: e.target.value }))}
              className="mt-1 block rounded-xl border-2 border-plum/15 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-ink/55">
            Hasta
            <input
              type="date"
              name="hasta"
              value={draft.hasta}
              onChange={(e) => setDraft((d) => ({ ...d, hasta: e.target.value }))}
              className="mt-1 block rounded-xl border-2 border-plum/15 px-3 py-2 text-sm"
            />
          </label>
          <button type="submit" className="rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white">
            Aplicar
          </button>
          <button
            type="button"
            disabled={!listo || busy || pdfBusy}
            onClick={() => void onPdf()}
            className="ml-auto inline-flex items-center gap-2 rounded-xl border-2 border-plum/20 px-4 py-2.5 text-sm font-bold text-plum disabled:opacity-40"
          >
            {pdfBusy ? <Loader2 className="animate-spin" size={16} /> : <Download size={16} />}
            Descargar PDF
          </button>
          {listo && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onLimpiar()}
              className="inline-flex items-center gap-2 rounded-xl border-2 border-plum/20 px-4 py-2.5 text-sm font-bold text-ink/70"
            >
              <Eraser size={16} /> Limpiar resultado
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {presets().map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => aplicarAtajo(p.desde, p.hasta)}
              className={`rounded-full px-3 py-1 text-sm font-bold transition ${
                atajoActivo === p.id ? "bg-plum text-white" : "border-2 border-plum/15 text-plum hover:bg-plum-soft"
              }`}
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
                  Ajuste sede y fechas con Aplicar o los atajos; las consultas a la base de datos solo se ejecutan al pulsar Procesar
                  (no al cargar la página). No ejecuta ETL.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={busy || (cuotaFinita && usos === 0)}
              onClick={() => void onProcesar()}
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {busy ? <Loader2 className="animate-spin" size={18} /> : <Cpu size={18} />}
              Procesar analítica {usos != null && cuotaFinita ? `(${usos} hoy)` : ""}
            </button>
          </div>
        </div>
      )}

      {listo && (
        <p className="mt-4 flex items-center gap-2 rounded-xl border border-cyan/30 bg-cyan/10 px-4 py-2 text-sm">
          <Cpu size={16} /> Analítica procesada
          {listo.meta?.generatedAt ? ` · ${new Date(listo.meta.generatedAt).toLocaleString("es-CO")}` : ""}
        </p>
      )}

      {listo && (
        <Section title="Indicadores del periodo" blurb="Resumen de todo el rango elegido.">
          <KpiGrid kpis={listo.kpis} months={Math.max(1, tablaRows.length)} />
        </Section>
      )}

      {listo && tablaRows.length > 0 && (
        <Section
          title={f.monthly ? "Desglose por mes" : "Periodo seleccionado"}
          blurb="Los mismos indicadores, separados por mes. Los meses con un evento clave se marcan porque sus datos pueden ser atípicos."
        >
          <MonthTable rows={tablaRows} monthly={f.monthly} />
          {(listo.eventos?.length ?? 0) > 0 && (
            <p className="text-xs text-ink/60">
              Eventos clave en el rango:{" "}
              {listo.eventos!.map((e) => e.nombre || e.titulo || "").filter(Boolean).join(" · ")}.
            </p>
          )}
        </Section>
      )}

      {listo && (
        <Section title="Ventas y gastos" blurb="Evolución en el tiempo y gastos por categoría.">
          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard title={`Ventas por ${per}`} caption="Ventas netas (sin anuladas, sin artísticos y menos devoluciones) en cada mes.">
              <VBars
                labels={labels}
                flags={flags}
                series={[{ name: "Ventas", color: C.magenta, values: valuesFromSeries(ventasSerie) }]}
                label="Ventas por mes"
              />
            </ChartCard>
            <ChartCard title={`Gastos por ${per}`} caption="Suma de los movimientos de caja de tipo gasto registrados en cada mes.">
              <VBars
                labels={labelsFromSeries(gastosSerie)}
                flags={flagsFromSeries(gastosSerie)}
                series={[{ name: "Gastos", color: C.plum, values: valuesFromSeries(gastosSerie) }]}
                label="Gastos por mes"
              />
            </ChartCard>
          </div>
          <ChartCard
            title="Cambio porcentual mes a mes"
            caption="Compara cada mes con el anterior: si las ventas suben más que los gastos el negocio gana eficiencia."
          >
            <ChangeBars rows={cambioRows} />
          </ChartCard>
          <ChartCard title="Gastos por categoría" caption="Qué proporción del gasto del periodo corresponde a cada categoría de caja.">
            <Donut items={toKV(graficos.gastosPorCategoria as { etiqueta: string; valor: number }[])} />
          </ChartCard>
        </Section>
      )}

      {listo && (
        <Section title="Productos" blurb="Unidades vendidas de productos normales (ya descontadas las devoluciones).">
          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard title="Unidades por categoría" caption="Qué categorías mueven más volumen en el periodo.">
              <HBars items={toKV(graficos.unidadesPorCategoria as { etiqueta: string; valor: number }[])} color={C.cyan} />
            </ChartCard>
            <ChartCard title="Más vendidos (Top 10)" caption="Los productos con más unidades vendidas.">
              <HBars items={toKV(graficos.topProductos as { etiqueta: string; valor: number }[])} color={C.magenta} />
            </ChartCard>
            <ChartCard title="Menos vendidos (10 últimos)" caption="Menor salida entre los que sí se vendieron.">
              <HBars items={toKV(graficos.bottomProductos as { etiqueta: string; valor: number }[])} color={C.sun} />
            </ChartCard>
          </div>
          {miniCats.length > 0 && (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {miniCats.map((c) => (
                <ChartCard
                  key={c.categoria}
                  title={c.categoria}
                  caption={`${num(c.unidades ?? 0)} unidades en la categoría; productos principales.`}
                >
                  <HBars items={toKV(c.items)} color={C.cyan} />
                </ChartCard>
              ))}
            </div>
          )}
        </Section>
      )}

      {listo && (
        <Section title="Sitio web" blurb="Visitas y clics de WhatsApp del sitio público. Estos datos no dependen de la sede.">
          {sitioBloqueado ? (
            <p className="rounded-xl border-2 border-plum/15 bg-plum-soft/30 p-4 text-sm text-ink/70">
              {(sitio.mensaje as string) || "Seguimiento del sitio no disponible."}
            </p>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <Stat l="Visitas" v={sitioNum(sitio.visitas)} />
                <Stat l="Clics WhatsApp carrito" v={sitioNum(sitio.clicsWhatsappCarrito)} />
                <Stat l="Clics WhatsApp promociones" v={sitioNum(sitio.clicsWhatsappPromociones)} />
              </div>
              <div className="grid gap-5 lg:grid-cols-2">
                <ChartCard title={`Visitas por ${per}`} caption="Cuántas veces se visitó el sitio en cada mes.">
                  <VBars
                    labels={labelsFromSeries(sitio.visitasPorMes as SeriePeriodo[])}
                    format={num}
                    axis={num}
                    series={[
                      {
                        name: "Visitas",
                        color: C.cyan,
                        values: valuesFromSeries(sitio.visitasPorMes as SeriePeriodo[]),
                      },
                    ]}
                    label="Visitas por mes"
                  />
                </ChartCard>
                <ChartCard title="Clics de WhatsApp por promoción" caption="Qué promociones generan más conversaciones.">
                  <HBars
                    items={toKV(sitio.promoClics as { etiqueta: string; valor: number }[])}
                    color={C.magenta}
                    empty="Aún no hay clics en promociones en este periodo."
                  />
                </ChartCard>
              </div>
            </>
          )}
        </Section>
      )}

      {listo && (
        <Section title="Inventario" blurb="Cuánto entra y cuánto sale, y dónde falta producto.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat l="Unidades en stock" v={kpiNum({ valor: inv.unidadesEnStock, estado: "disponible" })} />
            <Stat
              l="Bajo el mínimo"
              v={kpiNum({ valor: inv.bajoMinimo, estado: "disponible" })}
              hint="Productos con stock menor al mínimo"
              tone={Number(inv.bajoMinimo) > 0 ? C.magenta : C.cyan}
            />
            <Stat
              l="Entradas en periodo"
              v={num(
                ((inv.entradasSalidas as { entradas?: number }[]) ?? []).reduce((s, b) => s + (b.entradas ?? 0), 0),
              )}
              hint="Compras y ajustes positivos"
            />
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard title="Entradas vs. salidas" caption="Entradas: compras y ajustes. Salidas: ventas netas y mermas.">
              <VBars
                labels={labelsFromSeries((inv.entradasSalidas as { etiqueta: string }[])?.map((e) => ({ etiqueta: e.etiqueta, valor: 0 })))}
                format={num}
                axis={num}
                series={[
                  {
                    name: "Entradas",
                    color: C.cyan,
                    values: ((inv.entradasSalidas as { entradas?: number }[]) ?? []).map((b) => b.entradas ?? 0),
                  },
                  {
                    name: "Salidas",
                    color: C.magenta,
                    values: ((inv.entradasSalidas as { salidas?: number }[]) ?? []).map((b) => Math.max(0, b.salidas ?? 0)),
                  },
                ]}
                label="Entradas y salidas"
              />
            </ChartCard>
            <ChartCard title="Productos bajo el mínimo" caption="Mayor faltante primero.">
              {((inv.bajoMinimoTop as { etiqueta?: string; nombre?: string; stock?: number; minimo?: number }[]) ?? []).length ? (
                <HBars
                  items={(
                    (inv.bajoMinimoTop as { etiqueta?: string; nombre?: string; stock?: number; minimo?: number }[]) ?? []
                  ).map((b) => ({
                    k: `${b.etiqueta || b.nombre} (mín. ${b.minimo ?? "—"})`,
                    v: b.stock ?? 0,
                  }))}
                  color={C.magenta}
                  format={(n) => `${num(n)} en stock`}
                />
              ) : (
                <NoData text="Ningún producto está por debajo de su mínimo." />
              )}
            </ChartCard>
          </div>
          <ChartCard title="Mayor rotación" caption="Más vendidos frente al stock actual.">
            {((inv.rotacionTop as { etiqueta: string; vendidas?: number; stock?: number }[]) ?? []).length ? (
              <HBars
                items={((inv.rotacionTop as { etiqueta: string; vendidas?: number; stock?: number }[]) ?? []).map((x) => ({
                  k: `${x.etiqueta} (stock ${num(x.stock ?? 0)})`,
                  v: x.vendidas ?? 0,
                }))}
                color={C.plum}
                format={(n) => `${num(n)} vendidas`}
              />
            ) : (
              <NoData />
            )}
          </ChartCard>
        </Section>
      )}

      {listo && (
        <Section title="Devoluciones" blurb="Devoluciones parciales de productos normales dentro del periodo.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Stat l="Devoluciones" v={num(Number(dev.conteo ?? 0))} />
            <Stat l="Valor devuelto" v={cop(Number(dev.valor ?? 0))} hint="Ya descontado de las ventas" />
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard title={`Valor devuelto por ${per}`} caption="Dinero devuelto a clientes en cada mes.">
              <VBars
                labels={labelsFromSeries(dev.porMes as SeriePeriodo[])}
                series={[{ name: "Valor devuelto", color: C.sun, values: valuesFromSeries(dev.porMes as SeriePeriodo[]) }]}
                label="Devoluciones por mes"
              />
            </ChartCard>
            <ChartCard title="Más devueltos" caption="Productos con más unidades devueltas.">
              <HBars items={toKV(dev.topProductos as { etiqueta: string; valor: number }[])} color={C.sun} empty="No hay devoluciones en este periodo." />
            </ChartCard>
          </div>
        </Section>
      )}

      {listo &&
        (tiposExcl.length ? tiposExcl : art.valor || art.unidades ? [{ referencia: "ARTISTICOS", titulo: "PRODUCTOS ARTISTICOS", valor: art.valor, unidades: art.unidades, facturas: art.facturas, porMes: art.porMes, top: art.top, bottom: art.bottom }] : []).map((sec) => (
          <Section
            key={String("id_tipo_producto" in sec ? sec.id_tipo_producto : sec.referencia)}
            title={sec.titulo || `PRODUCTOS ${sec.referencia}`}
            blurb="Se facturan pero no suman a ventas ni a los indicadores principales (tipo con «Afecta venta diaria» desactivado)."
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat l="Valor facturado" v={cop(Number(sec.valor ?? 0))} />
              <Stat l="Unidades" v={num(Number(sec.unidades ?? 0))} />
              <Stat l={`Facturas con ${sec.referencia}`} v={num(Number(sec.facturas ?? 0))} />
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <ChartCard title="Unidades y valor por mes" caption={`Valor y unidades de ${sec.referencia}.`}>
                <div className="space-y-4">
                  <VBars
                    labels={labelsFromSeries(sec.porMes as SeriePeriodo[])}
                    series={[{ name: "Valor", color: C.magenta, values: ((sec.porMes as { valor?: number }[]) ?? []).map((b) => b.valor ?? 0) }]}
                    label={`Valor ${sec.referencia}`}
                  />
                  <VBars
                    labels={labelsFromSeries(sec.porMes as SeriePeriodo[])}
                    format={num}
                    axis={num}
                    series={[{ name: "Unidades", color: C.cyan, values: ((sec.porMes as { unidades?: number }[]) ?? []).map((b) => b.unidades ?? 0) }]}
                    label={`Unidades ${sec.referencia}`}
                  />
                </div>
              </ChartCard>
              <div className="space-y-5">
                <ChartCard title="Más vendidos" caption="Mayor salida en unidades.">
                  <HBars items={toKV(sec.top as { etiqueta: string; valor: number }[])} color={C.magenta} empty="Sin ventas en el periodo." format={(n) => `${num(n)} u.`} />
                </ChartCard>
                <ChartCard title="Menos vendidos" caption="Menor salida en unidades.">
                  <HBars items={toKV(sec.bottom as { etiqueta: string; valor: number }[])} color={C.sun} empty="Sin ventas en el periodo." format={(n) => `${num(n)} u.`} />
                </ChartCard>
              </div>
            </div>
          </Section>
        ))}

      <p className="mt-6 text-xs text-ink/50">Montos en pesos colombianos (COP). En los ejes, «mil» son miles y «M» millones.</p>
    </div>
  )
}