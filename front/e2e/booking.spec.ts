import { test, expect } from "@playwright/test";
test("design, publish, book and scan", async ({ page: p }) => {
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  const navigate = (name: string) =>
    p.getByRole("link", { name, exact: true }).click();
  const fill = (label: string, value: string) =>
    p.getByLabel(label, { exact: true }).fill(value);
  const title = "Evening " + Date.now();
  await p.goto("/");
  await expect(p.getByText("Local demo")).toBeVisible();
  await p.screenshot({ path: "test-results/dashboard.png", fullPage: true });
  await navigate("Venues");
  await navigate("New venue");
  await click("Generate grid");
  await fill("Venue name", title);
  await fill("City", "Pokhara");
  await click("Save 60 seats");
  await expect(p.getByText(title)).toBeVisible();
  await p.reload();
  await expect(p).toHaveURL(/\/venues$/);
  await expect(p.getByText(title)).toBeVisible();
  await navigate("Events");
  await navigate("Create event");
  await fill("Event title", title);
  await p.locator("select").selectOption({ label: title });
  await fill("Starts in Nepal", "2039-10-08T17:30");
  await fill("Price (NPR)", "500");
  await p.getByLabel("Cover image").setInputFiles("screens/dashboard.png");
  await click("Publish event");
  await expect(p.getByRole("heading", { name: title })).toBeVisible();
  await navigate("Overview");
  await navigate("Finance & promotions");
  await p.locator("select").last().selectOption({ label: title });
  await fill("Code", "SAVE20");
  await fill("Discount (%)", "20");
  await click("Save promo");
  await expect(p.getByText("SAVE20 · 20% off")).toBeVisible();
  await p.locator("select").first().selectOption({ label: title });
  await fill("Description", "Lights");
  await fill("Amount (NPR)", "100");
  await click("Save expense");
  await expect(p.getByText("Lights · NPR 100")).toBeVisible();
  await navigate("Discover");
  await expect(p.locator("img.poster").first()).toHaveJSProperty(
    "complete",
    true,
  );
  await expect
    .poll(() =>
      p
        .locator("img.poster")
        .first()
        .evaluate((el) => (el as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await p.getByRole("heading", { name: title }).click();
  await click("A1");
  await fill("Promo code", "save20");
  await click("Reserve seats");
  await expect(p.getByText("A1 · NPR 400")).toBeVisible();
  await expect(p).toHaveURL(/\/discover\/\d+$/);
  await p.reload();
  await expect(p.getByText("A1 · NPR 400")).toBeVisible();
  await p.goBack();
  await expect(p).toHaveURL(/\/discover$/);
  await p.goForward();
  await expect(p.getByText("A1 · NPR 400")).toBeVisible();
  await fill("Email", "guest@example.org");
  await click("Simulate payment");
  const code = await p.locator("code").innerText();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "test-results/ticket.png", fullPage: true });
  await navigate("Check-in");
  await p.getByLabel("QR photo").setInputFiles("test-results/ticket.png");
  await expect(p.getByLabel("Ticket code")).toHaveValue(code);
  await fill("Ticket code", code);
  await click("Admit guest");
  await expect(p.getByText(/Admitted/)).toBeVisible();
  await fill("Ticket code", code);
  await click("Admit guest");
  await expect(p.getByText(/already processed/)).toBeVisible();
});

test("seat holds reach a second browser before periodic refresh", async ({
  browser,
  page,
  baseURL,
}) => {
  const other = await browser.newPage({ baseURL });
  for (const p of [page, other]) {
    await p.goto("/");
    await p.getByRole("heading", { name: "Afterglow Music Festival" }).click();
  }
  const seat = other.getByRole("button", { name: "B5", exact: true });
  await expect(seat).toBeEnabled();
  await page.getByRole("button", { name: "B5", exact: true }).click();
  await page.getByText("Reserve seats").click();
  await expect(seat).toBeDisabled({ timeout: 4000 });
  await page.getByText("Release seats").click();
  await expect(seat).toBeEnabled({ timeout: 4000 });
  await other.close();
});
