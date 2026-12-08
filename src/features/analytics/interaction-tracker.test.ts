import { describe, expect, it, vi, beforeEach, afterEach } from "vitest"

async function flushMicrotasks(times = 8) {
  for (let i = 0; i < times; i += 1) {
    await Promise.resolve()
  }
}

describe("interaction-tracker", () => {
  beforeEach(() => {
    vi.resetModules()
    vi.useFakeTimers()
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it("no envía con tracking desactivado (D-A6)", async () => {
    vi.stubEnv("VITE_TRACKING_WHATSAPP_PROMO_ENABLED", "false")
    const { encolarInteraccion, resetInteractionTrackerForTests } = await import("./interaction-tracker")
    resetInteractionTrackerForTests()
    encolarInteraccion({ boton: "whatsapp_promo", pantalla: "home", id_promocion: 3 })
    await vi.advanceTimersByTimeAsync(2000)
    await flushMicrotasks()
    expect(fetch).not.toHaveBeenCalled()
  })

  it("agrupa clics y envía lote al backend", async () => {
    vi.stubEnv("VITE_TRACKING_WHATSAPP_PROMO_ENABLED", "true")
    const { encolarInteraccion, resetInteractionTrackerForTests } = await import("./interaction-tracker")
    resetInteractionTrackerForTests()
    encolarInteraccion({ boton: "whatsapp_promo", pantalla: "home", id_promocion: 3 })
    await vi.advanceTimersByTimeAsync(1300)
    await flushMicrotasks()
    expect(fetch).toHaveBeenCalledTimes(1)
    const [, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit]
    const body = JSON.parse(String(init.body)) as { interacciones: unknown[] }
    expect(body.interacciones).toHaveLength(1)
  })
})