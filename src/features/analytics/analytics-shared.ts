export const MONTHS_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]

const pad = (n: number) => String(n).padStart(2, "0")
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

export const daysInMonth = (y: number, m1: number) => new Date(Date.UTC(y, m1, 0)).getUTCDate()

export const bogotaToday = () => new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 10)

export const addDays = (day: string, n: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10)

export type Filters = { sede: string; desde: string; hasta: string; monthly: boolean }

const validDay = (s: string) => DAY_RE.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`))

export function defaultRange(): { desde: string; hasta: string } {
  const hasta = bogotaToday()
  const desde = addDays(hasta, -29)
  return { desde, hasta }
}

export function parseFilters(sp: URLSearchParams): Filters {
  let desde = sp.get("desde") ?? ""
  let hasta = sp.get("hasta") ?? ""
  if (!validDay(desde)) desde = ""
  if (!validDay(hasta)) hasta = ""
  if (!desde && !hasta) {
    const d = defaultRange()
    desde = d.desde
    hasta = d.hasta
  } else if (!desde && hasta) desde = addDays(hasta, -29)
  else if (desde && !hasta) hasta = bogotaToday()
  if (hasta < desde) [desde, hasta] = [hasta, desde]
  const [hy, hm] = hasta.split("-").map(Number)
  const monthly = desde.endsWith("-01") && hasta === `${hy}-${pad(hm)}-${pad(daysInMonth(hy, hm))}`
  return { sede: sp.get("sede") ?? "", desde, hasta, monthly }
}

export function presets(today = bogotaToday()) {
  const y = Number(today.slice(0, 4))
  const m = Number(today.slice(5, 7))
  const q0 = Math.floor((m - 1) / 3) * 3 + 1
  return [
    { id: "30d", label: "Últimos 30 días", ...defaultRange() },
    { id: "anio", label: "Este año", desde: `${y}-01-01`, hasta: `${y}-12-31` },
    { id: "mes", label: "Mes actual", desde: `${y}-${pad(m)}-01`, hasta: `${y}-${pad(m)}-${pad(daysInMonth(y, m))}` },
    {
      id: "trimestre",
      label: "Trimestre",
      desde: `${y}-${pad(q0)}-01`,
      hasta: `${y}-${pad(q0 + 2)}-${pad(daysInMonth(y, q0 + 2))}`,
    },
  ]
}

export function reportFileName(desde: string, hasta: string) {
  const [y1, m1, d1] = desde.split("-").map(Number)
  const [, , d2] = hasta.split("-").map(Number)
  const [y2, m2] = hasta.split("-").map(Number)
  const year = y1 === y2 ? String(y1) : `${y1}-${y2}`
  const months =
    y1 === y2 && m1 === m2 ? MONTHS_SHORT[m1 - 1] : `${MONTHS_SHORT[m1 - 1]}A${MONTHS_SHORT[m2 - 1]}`
  return `Reporte_${year}_${months}_${pad(d1)}${MONTHS_SHORT[m1 - 1]}-${d2}${MONTHS_SHORT[m2 - 1]}.pdf`
}

export const fmtDay = (day: string) => {
  const [y, m, d] = day.split("-").map(Number)
  return `${d} ${MONTHS_SHORT[m - 1]} ${y}`
}

export function qs(o: Record<string, string | undefined>) {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(o)) if (v) q.set(k, v)
  const s = q.toString()
  return s ? `?${s}` : ""
}

/** Parámetros de URL para react-router (sin prefijo ?). */
export function filtersToParams(f: Pick<Filters, "sede" | "desde" | "hasta">): URLSearchParams {
  const p = new URLSearchParams()
  if (f.sede) p.set("sede", f.sede)
  p.set("desde", f.desde)
  p.set("hasta", f.hasta)
  return p
}