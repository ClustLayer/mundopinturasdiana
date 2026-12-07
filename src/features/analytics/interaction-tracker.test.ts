import { describe, expect, it, vi, beforeEach, afterEach } from "vitest"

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
    const { encolarInteraccion } = await import("./interaction-tracker")
    encolarInteraccion({ boton: "whatsapp_promo", pantalla: "home", id_promocion: 3 })
    await vi.advanceTimersByTimeAsync(2000)
    expect(fetch).not.toHaveBeenCalled()
  })

  it("agrupa clics y envía lote al backend", async () => {
    vi.stubEnv("VITE_TRACKING_WHATSAPP_PROMO_ENABLED", "true")
    const { encolarInteraccion } = await import("./interaction-tracker")
    encolarInteraccion({ boton: "whatsapp_promo", pantalla: "home", id_promocion: 3 })
    await vi.advanceTimersByTimeAsync(1300)
    expect(fetch).toHaveBeenCalledTimes(1)
    const [, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit]
    const body = JSON.parse(String(init.body)) as { interacciones: unknown[] }
    expect(body.interacciones).toHaveLength(1)
  })
})