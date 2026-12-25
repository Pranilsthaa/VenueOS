import { test, expect } from "@playwright/test";
test("design, publish, book and scan", async ({ page: p }) => {
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  const fill = (label: string, value: string) =>
    p.getByLabel(label, { exact: true }).fill(value);
  const title = "Evening " + Date.now();
  await p.goto("/");
  await expect(p.getByText("Local demo")).toBeVisible();
  await p.screenshot({ path: "test-results/dashboard.png", fullPage: true });
  await click("Venues");
  await click("New venue");
  await click("Generate grid");
  await fill("Venue name", title);
  await fill("City", "Pokhara");
  await click("Save 60 seats");
  await expect(p.getByText(title)).toBeVisible();
  await p.reload();
  await click("Venues");
  await expect(p.getByText(title)).toBeVisible();
  await click("Events");
  await click("Create event");
  await fill("Event title", title);
  await p.locator("select").selectOption({ label: title });
  await fill("Starts in Nepal", "2039-10-08T17:30");
  await fill("Price (NPR)", "500");
  await p.getByLabel("Cover image").setInputFiles("docs/screens/dashboard.png");
  await click("Publish event");
  await expect(p.getByRole("heading", { name: title })).toBeVisible();
  await click("Discover");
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
  await click("Reserve seats");
  await fill("Email", "guest@example.org");
  await click("Simulate payment");
  const code = await p.locator("code").innerText();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "test-results/ticket.png", fullPage: true });
  await click("Check-in");
  await p.getByLabel("QR photo").setInputFiles("test-results/ticket.png");
  await expect(p.getByLabel("Ticket code")).toHaveValue(code);
  await fill("Ticket code", code);
  await click("Admit guest");
  await expect(p.getByText(/Admitted/)).toBeVisible();
  await fill("Ticket code", code);
  await click("Admit guest");
  await expect(p.getByText(/already processed/)).toBeVisible();
});
