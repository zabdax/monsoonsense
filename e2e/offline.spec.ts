import { expect, test } from "@playwright/test";

// Every page of the static export. The fair laptop may have no Wi-Fi, so each one must load
// from the local build alone: no console errors, no 404s, no request that leaves localhost.
const routes = [
  "/",
  "/app/",
  "/app/observatory/",
  "/app/forecast/",
  "/app/decision/",
  "/app/validation/",
  "/app/methods/",
  "/app/findings/",
  "/app/atlas/",
  "/farmer/",
];

for (const route of routes) {
  test(`${route} loads offline with no errors`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL ?? "").origin;
    const problems: string[] = [];
    // Live-only refreshes with a bundled fallback: blocked here too, but trying them is allowed.
    const optional = (url: string) => url.startsWith("https://celestrak.org/");

    // Offline: anything that is not our own server is blocked and reported.
    await page.route("**/*", (r) => {
      const url = r.request().url();
      if (
        url.startsWith(origin) ||
        url.startsWith("data:") ||
        url.startsWith("blob:")
      ) {
        return r.continue();
      }
      if (!optional(url)) problems.push(`external request: ${url}`);
      return r.abort();
    });
    page.on("console", (m) => {
      if (m.type() === "error" && !optional(m.location().url))
        problems.push(`console error: ${m.text()}`);
    });
    page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
    page.on("response", (r) => {
      if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`);
    });

    await page.goto(route);
    await expect(page.locator("h1").first()).toBeVisible();
    // Let charts and data fetches finish so late errors are caught. networkidle is avoided: it is flaky on heavy pages.
    await page.waitForTimeout(1500);
    expect(problems).toEqual([]);
  });
}
