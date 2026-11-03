import { expect, test, type Page } from "@playwright/test";

const EMAIL = process.env.E2E_EMAIL!;
const PASSWORD = process.env.E2E_PASSWORD!;
const shots = process.env.E2E_SCREENSHOTS; // folder to save screenshots in, if set

async function signIn(page: Page) {
  await page.goto("/leads");
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/leads$/);
}

test("sends a visitor without a session to the login page", async ({ page }) => {
  await page.goto("/leads/00000000-0000-4000-8000-000000000001");
  await expect(page).toHaveURL(/\/login\?next=/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("refuses a wrong password", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill("definitely-not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "wrong" })).toHaveText("Email or password is wrong.");
  await expect(page).toHaveURL(/\/login/);
});

test("login, filter, open a lead, mark handled, reopen, log out", async ({ page }, info) => {
  await signIn(page);

  // The list: open leads by default, Maria (newest, Hot 95) is on top.
  const rows = page.getByTestId("lead-row");
  await expect(rows.first()).toContainText("Maria Santos");
  await expect(page.getByTestId("result-count")).toContainText("leads");
  if (shots) await page.screenshot({ path: `${shots}/list-${info.project.name}.png`, fullPage: info.project.name === "mobile" });

  // Filter: Hot only, highest score first.
  await page.getByLabel("Temperature").selectOption("Hot");
  await expect(page).toHaveURL(/temperature=Hot/);
  await page.getByLabel("Sort").selectOption("score_desc");
  await expect(page).toHaveURL(/sort=score_desc/);
  await expect(rows.first()).toContainText("Maria Santos");
  for (const badge of await page.locator(".lead-row .badge-hot").all()) await expect(badge).toHaveText("Hot");

  // Search.
  await page.getByLabel("Search").fill("Dubai");
  await page.getByLabel("Search").press("Enter");
  await expect(page).toHaveURL(/q=Dubai/);
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("Fatima Al-Sayed");

  // No results.
  await page.getByLabel("Search").fill("zzzz-nothing-matches");
  await page.getByLabel("Search").press("Enter");
  await expect(page.getByRole("status")).toContainText("No leads match");
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/leads$/);

  // Detail with the AI assessment.
  await page.getByRole("link", { name: "Maria Santos" }).click();
  await expect(page.getByRole("heading", { name: "Maria Santos" })).toBeVisible();
  await expect(page.getByTestId("ai-reason")).toContainText("approved budget");
  await expect(page.getByText("Suggested next step")).toBeVisible();
  if (shots) await page.screenshot({ path: `${shots}/detail-${info.project.name}.png`, fullPage: true });

  // Mark handled, then check it left the open list and shows under Handled.
  await page.getByRole("button", { name: "Mark handled" }).click();
  await expect(page.getByRole("button", { name: "Reopen" })).toBeVisible();
  await expect(page.locator(".ai-row [data-status]")).toHaveText("Handled");
  await page.getByRole("link", { name: "Back to leads" }).click();
  await expect(rows.first()).not.toContainText("Maria Santos");
  await page.getByLabel("Status").selectOption("handled");
  await expect(page.getByRole("link", { name: "Maria Santos" })).toBeVisible();

  // Reopen from the list itself.
  const mariaRow = rows.filter({ hasText: "Maria Santos" });
  await mariaRow.getByRole("button", { name: "Reopen" }).click();
  await expect(page.getByRole("link", { name: "Maria Santos" })).toHaveCount(0);
  await page.getByLabel("Status").selectOption("open");
  await expect(rows.first()).toContainText("Maria Santos");

  // Log out ends the session.
  const logout = page.getByRole("button", { name: "Log out" });
  await logout.click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/leads");
  await expect(page).toHaveURL(/\/login/);
});
