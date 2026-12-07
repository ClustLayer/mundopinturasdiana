import { cop, num } from "./charts"
import { kpiMoney, kpiPct } from "../../../features/analytics/report-helpers"

const MARGIN_NOTE =
  "Margen de ganancia = (ventas − costo de lo vendido − gastos) ÷ ventas. El costo sale del precio de costo de cada producto vendido."

export function KpiGrid({
  kpis,
  months,
}: {
  kpis: Record<string, unknown>
  months: number
}) {
  const cards: { l: string; v: string; hint?: string; title?: string }[] = [
    { l: "Total de ventas", v: kpiMoney(kpis.ventasNetas), hint: "Sin artísticos" },
    { l: "Ticket promedio", v: kpiMoney(kpis.ticketPromedio), hint: "Promedio por venta" },
    { l: "Promedio mensual", v: kpiMoney(kpis.promedioMensual), hint: `Ventas ÷ ${months} ${months === 1 ? "periodo" : "meses"}` },
    { l: "Total de gastos", v: kpiMoney(kpis.gastos) },
    { l: "Total de entregas", v: kpiMoney(kpis.entregas), hint: "Entregas de dinero" },
    { l: "Total de transferencias", v: kpiMoney(kpis.transferencias) },
    { l: "Total de ahorros", v: kpiMoney(kpis.ahorros) },
    { l: "Margen de ganancia", v: kpiPct(kpis.margen), hint: "(Ventas − costo − gastos) ÷ ventas", title: MARGIN_NOTE },
    { l: "Ratio de gastos", v: kpiPct(kpis.ratioGastos), hint: "Gastos ÷ ventas" },
  ]
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.l} title={c.title} className="rounded-2xl border-2 border-plum/10 bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-ink/55">{c.l}</p>
            <p className="font-display text-3xl font-extrabold text-plum">{c.v}</p>
            {c.hint && <p className="mt-1 text-xs text-ink/55">{c.hint}</p>}
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-ink/55">
        {MARGIN_NOTE} Las ventas excluyen anuladas y productos artísticos, y descuentan devoluciones.
      </p>
    </>
  )
}

type TablaFila = {
  bucket: string
  ventas?: number | null
  numero?: number | null
  ticket?: number | null
  gastos?: number | null
  entregas?: number | null
  transferencias?: number | null
  ahorros?: number | null
  margen?: number | null
  ratioGastos?: number | null
  eventos?: string[]
}

function cellMoney(n: number | null | undefined) {
  if (n == null) return "—"
  return cop(n)
}

function cellPct(n: number | null | undefined) {
  if (n == null) return "—"
  return `${n.toFixed(1).replace(".", ",")}%`
}

export function MonthTable({ rows, monthly }: { rows: TablaFila[]; monthly: boolean }) {
  const cols = ["Ventas", "Nº", "Ticket", "Gastos", "Entregas", "Transf.", "Ahorros", "Margen", "Ratio gastos"]
  const cells = (m: TablaFila) => [
    cellMoney(m.ventas),
    m.numero == null ? "—" : num(m.numero),
    m.ticket == null ? "—" : cop(m.ticket),
    cellMoney(m.gastos),
    cellMoney(m.entregas),
    cellMoney(m.transferencias),
    cellMoney(m.ahorros),
    cellPct(m.margen),
    cellPct(m.ratioGastos),
  ]
  const total: TablaFila = rows.reduce(
    (acc, r) => ({
      bucket: "Total",
      ventas: (acc.ventas ?? 0) + (r.ventas ?? 0),
      numero: (acc.numero ?? 0) + (r.numero ?? 0),
      gastos: acc.gastos,
      entregas: acc.entregas,
      transferencias: acc.transferencias,
      ahorros: acc.ahorros,
    }),
    { bucket: "Total", ventas: 0, numero: 0 },
  )
  total.ticket = total.numero ? (total.ventas ?? 0) / (total.numero ?? 1) : null
  return (
    <div className="overflow-x-auto rounded-2xl border-2 border-plum/10 bg-white">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead className="bg-plum-soft text-xs uppercase tracking-wider text-plum">
          <tr>
            <th className="px-3 py-2.5">{monthly ? "Mes" : "Periodo"}</th>
            {cols.map((c) => (
              <th key={c} className="px-3 py-2.5 text-right">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.bucket} className="border-t border-plum/10">
              <th className="whitespace-nowrap px-3 py-2 font-bold text-plum">
                {b.bucket}
                {(b.eventos?.length ?? 0) > 0 && (
                  <span
                    title={`Evento clave: ${b.eventos?.join(", ")}`}
                    className="ml-2 rounded-full bg-sun px-2 py-0.5 align-middle text-[10px] font-bold uppercase text-ink"
                  >
                    evento clave
                  </span>
                )}
              </th>
              {cells(b).map((c, i) => (
                <td key={i} className="px-3 py-2 text-right font-mono text-xs">
                  {c}
                </td>
              ))}
            </tr>
          ))}
          <tr className="border-t-2 border-plum/30 bg-paper font-bold">
            <th className="px-3 py-2.5 text-plum">Total</th>
            {cells(total).map((c, i) => (
              <td key={i} className="px-3 py-2.5 text-right font-mono text-xs">
                {c}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  )
}

export const Section = ({ title, blurb, children }: { title: string; blurb?: string; children: React.ReactNode }) => (
  <section className="mt-8">
    <h2 className="font-display text-2xl font-extrabold text-plum">{title}</h2>
    {blurb && <p className="mb-3 mt-1 max-w-3xl text-sm text-ink/60">{blurb}</p>}
    <div className="mt-3 space-y-5">{children}</div>
  </section>
)

export const Stat = ({ l, v, hint, tone }: { l: string; v: string; hint?: string; tone?: string }) => (
  <div className="rounded-2xl border-2 border-plum/10 bg-white p-5">
    <p className="text-xs font-bold uppercase tracking-wider text-ink/55">{l}</p>
    <p className="font-display text-3xl font-extrabold" style={tone ? { color: tone } : undefined}>
      <span className={tone ? "" : "text-plum"}>{v}</span>
    </p>
    {hint && <p className="mt-1 text-xs text-ink/55">{hint}</p>}
  </div>
)

export function PendienteModulo({ mensaje }: { mensaje?: string }) {
  return (
    <p className="rounded-xl border-2 border-dashed border-plum/15 p-4 text-sm text-ink/60">
      {mensaje || "Pendiente de integración del módulo operativo."}
    </p>
  )
}