import { describe, expect, it } from "vitest"
import { defaultRange, parseFilters } from "./analytics-shared"

describe("analytics-shared", () => {
  it("periodo por defecto 30 días", () => {
    const f = parseFilters(new URLSearchParams())
    const d = defaultRange()
    expect(f.desde).toBe(d.desde)
    expect(f.hasta).toBe(d.hasta)
  })
})