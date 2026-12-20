import { test, expect } from "@playwright/test";

const viewports = [
  { name: "360", width: 360, height: 780 },
  { name: "390", width: 390, height: 844 },
  { name: "768", width: 768, height: 1024 },
  { name: "1280", width: 1280, height: 900 },
];

for (const viewport of viewports) {
  test(`login renders without horizontal overflow at ${viewport.name}px`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/login", { waitUntil: "load" });
    await expect(page.getByRole("heading", { name: /acceso privado|segundo factor/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /entrar|verificar y entrar/i })).toBeVisible();
    const mark = page.locator("[data-brand-mark]");
    await expect(mark).toBeVisible();
    const logo = mark.locator("[data-brand-logo]");
    await expect(logo).toBeVisible();
    await expect.poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    const contrast = await mark.evaluate((element) => ({
      frame: getComputedStyle(element).backgroundColor,
      plate: getComputedStyle(element.firstElementChild!).backgroundColor,
    }));
    expect(contrast).toEqual({ frame: "rgb(15, 15, 14)", plate: "rgb(255, 255, 255)" });
    await expect
      .poll(async () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).catch(() => 999))
      .toBeLessThanOrEqual(1);
  });
}

test("protected route redirects to login without session", async ({ page }) => {
  await page.goto("/hoy");
  await expect(page).toHaveURL(/\/login/);
});

test("offline page and PWA assets respond", async ({ page, request }) => {
  await page.goto("/offline");
  await expect(page.getByRole("heading", { name: /sin conexión/i })).toBeVisible();
  for (const path of ["/manifest.webmanifest", "/sw.js", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/maskable-512.png", "/icons/apple-touch-icon.png"]) {
    const response = await request.get(path);
    expect(response.status(), `${path} status`).toBe(200);
  }
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.short_name).toBe("SIS");
  expect(manifest.display).toBe("standalone");
});

test("service worker registers and controls the page", async ({ page }) => {
  await page.goto("/login");
  await expect
    .poll(async () => page.evaluate(async () => Boolean(await navigator.serviceWorker.getRegistration())))
    .toBe(true);
});

test("no text below 12px on login at 390px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login", { waitUntil: "load" });
  await expect(page.getByRole("button", { name: /entrar/i })).toBeVisible();
  const tiny = await page.evaluate(() => {
    const offenders: string[] = [];
    const elements = Array.from(document.querySelectorAll<HTMLElement>("body *"));
    for (const element of elements) {
      if (!element.textContent?.trim()) continue;
      if (element.children.length > 0) continue;
      const style = window.getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const size = parseFloat(style.fontSize);
      if (size < 12) offenders.push(`${element.tagName.toLowerCase()}.${element.className} → ${size}px`);
    }
    return offenders;
  });
  expect(tiny, tiny.join("\n")).toHaveLength(0);
});

test("touch targets meet 44px on mobile login", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login", { waitUntil: "load" });
  await expect(page.getByRole("button", { name: /entrar/i })).toBeVisible();
  const small = await page.evaluate(() => {
    const offenders: string[] = [];
    for (const element of Array.from(document.querySelectorAll<HTMLElement>("button, a, input, select, textarea, [role=button]"))) {
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      if (rect.height < 43.5) offenders.push(`${element.tagName.toLowerCase()} "${(element.textContent || element.getAttribute("aria-label") || "").trim().slice(0, 32)}" → ${rect.height.toFixed(1)}px`);
    }
    return offenders;
  });
  expect(small, small.join("\n")).toHaveLength(0);
});
