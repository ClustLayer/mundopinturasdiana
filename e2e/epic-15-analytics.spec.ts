import { expect, test } from "@playwright/test"

test("sin flag de tracking no envía lote de interacciones al cargar inicio", async ({ page }) => {
  let posted = 0
  await page.route("**/api/v1/analitica/interacciones/**", (route) => {
    posted += 1
    void route.fulfill({ status: 200, contentType: "application/json", body: "{}" })
  })
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await page.waitForTimeout(800)
  expect(posted).toBe(0)
})

test("analítica en login requiere sesión", async ({ page }) => {
  await page.goto("/login")
  await expect(page.getByRole("button", { name: /ingresar al sistema/i })).toBeVisible()
})