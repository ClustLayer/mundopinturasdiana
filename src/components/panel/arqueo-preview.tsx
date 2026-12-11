import { Download } from "lucide-react"
import { money } from "../../features/caja/format"
import type { CuadreCaja } from "../../features/caja/types"
import { Modal, btnGhost, btnPrimary } from "./kit"

type Detalle = CuadreCaja & {
  id_reporte_diario?: number
  efectivo_declarado?: number
  diferencia?: number
  observaciones?: string
}

function row(l: string, v: number, sign = "") {
  return (
    <div className="flex justify-between py-2 text-sm">
      <dt>{l}</dt>
      <dd className="font-bold">
        {sign}
        {money(v)}
      </dd>
    </div>
  )
}

export function ArqueoPreviewModal({
  open,
  detalle,
  busyPdf,
  onClose,
  onPdf,
}: {
  open: boolean
  detalle: Detalle | null
  busyPdf?: boolean
  onClose: () => void
  onPdf: () => void
}) {
  if (!open || !detalle) return null
  const c = detalle
  const nVentas = c.cantidad_ventas ?? 0
  const expected = c.efectivo_esperado || 0
  const contado = c.efectivo_declarado
  const diff = c.diferencia

  return (
    <Modal open title={`Arqueo · ${c.fecha} · ${c.sede}`} onClose={onClose} wide>
      <p className="text-xs font-bold uppercase tracking-wider text-ink/55">{c.estado_jornada}</p>
      <dl className="mt-3 divide-y divide-plum/10 rounded-2xl border-2 border-plum/10 bg-paper p-4">
        {row("Base inicial", c.base_inicial)}
        {row("Entrega", c.entrega)}
        {row(`Ventas en efectivo (${nVentas} ventas)`, c.ventas_efectivo, "+ ")}
        {row("Adiciones de base", c.adiciones, "+ ")}
        {row("Gastos", c.gastos, "− ")}
        {row("Ahorros", c.ahorros, "− ")}
        {row("Transferencias (bloqueadas)", c.transferencias, "− ")}
        {row("Entrega", c.entrega, "− ")}
        <div className="flex justify-between py-3">
          <dt className="font-extrabold text-plum">Efectivo esperado</dt>
          <dd className="font-display text-2xl font-extrabold text-plum">{money(expected)}</dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-ink/55">
        Transferencia POS {money(c.ventas_transferencia)} · tarjeta {money(c.ventas_tarjeta)}.
        {c.entrega_nota ? ` Nota entrega: ${c.entrega_nota}` : ""}
      </p>
      {(contado != null || diff != null) && (
        <div className="mt-4 rounded-xl border border-plum/15 bg-white p-4 text-sm">
          <p>
            <span className="font-semibold">Efectivo contado:</span> {money(contado ?? 0)}
          </p>
          <p className="mt-1">
            <span className="font-semibold">Diferencia:</span>{" "}
            <span className={Number(diff) === 0 ? "text-emerald-700" : "text-rose-600"}>{money(diff ?? 0)}</span>
          </p>
          {c.observaciones && <p className="mt-2 text-ink/65">{c.observaciones}</p>}
        </div>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className={btnGhost} onClick={onClose}>
          Cerrar
        </button>
        <button type="button" className={btnPrimary} disabled={busyPdf} onClick={onPdf}>
          <Download size={16} className="mr-1 inline" />
          {busyPdf ? "Generando…" : "Descargar PDF"}
        </button>
      </div>
    </Modal>
  )
}