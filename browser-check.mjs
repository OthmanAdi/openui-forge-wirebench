import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({
  channel: process.env.WIREBENCH_BROWSER || "msedge",
  headless: true,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const url = process.argv[2] || "http://127.0.0.1:4367/";
  await page.goto(url);
  await page.getByRole("button", { name: "Run stream" }).click();
  await page.getByRole("heading", { name: "Adapter mismatch" }).waitFor();
  await page.getByRole("button", { name: "Apply suggested adapter" }).click();
  await page.getByText("Connected", { exact: true }).waitFor();
  assert.equal(await page.getByRole("checkbox").count(), 3);
  await page.getByRole("checkbox").first().check();
  await page.getByText("1 of 3 checked").waitFor();
  await page.getByRole("button", { name: "OpenUI Lang" }).click();
  assert.match(
    await page.locator(".terminal pre").innerText(),
    /root = Checklist/,
  );
  const exported = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export trace" }).click();
  const download = await exported;
  assert.equal(download.suggestedFilename(), "wirebench-trace.json");
  await page.getByLabel("Backend template").selectOption("node");
  await page.getByLabel("Model response").selectOption("compare");
  await page.getByRole("button", { name: "Run stream" }).click();
  await page.getByRole("heading", { name: "Adapter mismatch" }).waitFor();
  await page.getByRole("button", { name: "Apply suggested adapter" }).click();
  await page.getByText("Connected", { exact: true }).waitFor();
  await page.getByRole("heading", { name: "Wire protocols" }).waitFor();
  assert.equal(await page.locator(".formats dt").count(), 2);
  await page.locator(".import summary").click();
  await page.getByRole("button", { name: "Load sample" }).click();
  const external = [];
  page.on("request", (req) => external.push(req.url()));
  await page.getByRole("button", { name: "Test both adapters" }).click();
  await page.getByText("NDJSON reader · 0 characters").waitFor();
  assert.equal(external.length, 0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.getByRole("button", { name: "Run stream" }).click();
  await page.getByRole("heading", { name: "Adapter mismatch" }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Verified checklist, repair, alternate backend, comparison, download, local adapter probe, mobile width and no page exceptions at " +
      url,
  );
} finally {
  await browser.close();
}
