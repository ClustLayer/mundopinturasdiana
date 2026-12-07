import { describe, expect, it } from "vitest"
import { kpiMoney, kpiPct, toKV, valuesFromSeries } from "./report-helpers"

describe("report-helpers", () => {
  it("toKV mapea etiqueta/valor", () => {
    expect(toKV([{ etiqueta: "A", valor: 3 }])).toEqual([{ k: "A", v: 3 }])
  })

  it("valuesFromSeries", () => {
    expect(valuesFromSeries([{ etiqueta: "Ene", valor: 10, evento: true }])).toEqual([10])
  })

  it("kpiMoney pendiente", () => {
    expect(kpiMoney({ estado: "pendiente_modulo", mensaje: "X" })).toBe("X")
  })

  it("kpiPct margen", () => {
    expect(kpiPct({ estado: "disponible", porcentaje: 12.5 })).toBe("12,5%")
  })
})