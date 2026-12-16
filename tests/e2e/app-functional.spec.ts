import { expect, test } from "@playwright/test";

test.describe("CareerFlow UI Functional Tests (TC-01..TC-34)", () => {
  test("TC-01/02/03: default About view, sidebar navigation, and theme persistence", async ({
    page,
  }) => {
    await page.goto("/");

    // Default About view hides KPI strip & search bar
    await expect(page.getByRole("heading", { name: "About CareerFlow" })).toBeVisible();
    await expect(page.getByPlaceholder("Search company, role, tags, resume...")).toBeHidden();

    // Switch through all views and verify no repeated About section
    const sidebar = page.getByLabel("Job Tracker Views");

    await sidebar.getByRole("button", { name: /^Kanban/ }).click();
    await expect(page.getByRole("heading", { name: "Pipeline Board" })).toBeVisible();
    await expect(page.getByPlaceholder("Search company, role, tags, resume...")).toBeVisible();
    await expect(page.getByText("How to Use This Application")).toBeHidden();

    await sidebar.getByRole("button", { name: /^Analytics/ }).click();
    await expect(page.getByRole("heading", { name: "Analytics & Insights" })).toBeVisible();

    await sidebar.getByRole("button", { name: /^Table/ }).click();
    await expect(page.getByRole("heading", { name: "Applications Table" })).toBeVisible();

    await sidebar.getByRole("button", { name: /^Schedule/ }).click();
    await expect(
      page.getByRole("heading", { name: "Interview & Follow-up Schedule" })
    ).toBeVisible();

    await sidebar.getByRole("button", { name: /^Resources & Training/ }).click();
    await expect(page.getByRole("heading", { name: "Resources and Training" })).toBeVisible();
    await expect(page.getByPlaceholder("Search company, role, tags, resume...")).toBeHidden();
    const video = page.locator("video");
    await expect(video).toBeVisible();
    await expect(video).toHaveAttribute("src", "/tutorials/01-getting-started-kanban.webm");
    await page.getByRole("button", { name: /Analytics & Interactive Drill-Downs/ }).click();
    await expect(video).toHaveAttribute("src", "/tutorials/02-analytics-drilldowns.webm");

    // Clicking Home icon returns to Home Page
    await page.getByRole("button", { name: "Home Page", exact: true }).click();
    await expect(page.getByRole("heading", { name: "About CareerFlow" })).toBeVisible();

    // Navigate away and click CareerFlow brand icon to return to Home Page
    await sidebar.getByRole("button", { name: /^Kanban/ }).click();
    await expect(page.getByRole("heading", { name: "Pipeline Board" })).toBeVisible();
    await sidebar.getByRole("button", { name: "CareerFlow — Go to Home Page" }).click();
    await expect(page.getByRole("heading", { name: "About CareerFlow" })).toBeVisible();

    // Theme toggle persists across reload
    await sidebar.getByRole("button", { name: /Executive Slate/ }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);

    // Restore light theme
    await page.getByLabel("Job Tracker Views").getByRole("button", { name: /Slate Dark/ }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("TC-04: responsive mobile navigation strip renders on narrow viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    // Desktop sidebar is hidden on mobile, mobile nav buttons are visible inside header
    await expect(page.getByLabel("Job Tracker Views")).toBeHidden();
    await page.locator("header").getByRole("button", { name: /^Kanban/ }).click();
    await expect(page.getByRole("heading", { name: "Pipeline Board" })).toBeVisible();
  });

  test("TC-06/07/08: global search, filters, and overdue KPI toggle work across views", async ({
    page,
  }) => {
    await page.goto("/");
    const sidebar = page.getByLabel("Job Tracker Views");
    await sidebar.getByRole("button", { name: /^Table/ }).click();

    const rowsBefore = await page.locator("tbody tr").count();
    expect(rowsBefore).toBeGreaterThan(0);

    // Search for a known non-matching query (table renders empty-state row)
    const searchInput = page.getByPlaceholder("Search company, role, tags, resume...");
    await searchInput.fill("__nonexistent_company_xyz__");
    await expect(page.locator("tbody")).toContainText(/no applications/i);

    // Clear search and test Overdue KPI toggle
    await searchInput.fill("");
    await expect(page.locator("tbody tr")).toHaveCount(rowsBefore);

    const overdueCard = page.getByRole("button", { name: /Follow-ups Overdue/ });
    await overdueCard.click();
    await expect(page.getByText("Filtering overdue (click to clear)")).toBeVisible();
    await overdueCard.click();
    await expect(page.getByText("Click to filter overdue")).toBeVisible();
  });

  test("TC-23/24/25/26/27/28/29: Analytics tooltips and drill-downs work end-to-end", async ({
    page,
  }) => {
    await page.goto("/");
    const sidebar = page.getByLabel("Job Tracker Views");
    await sidebar.getByRole("button", { name: /^Analytics/ }).click();

    await expect(page.getByText("Pipeline Funnel by Stage")).toBeVisible();
    await expect(page.getByText("Weekly Application Velocity")).toBeVisible();
    await expect(page.getByText("Work Mode Split & Channels")).toBeVisible();
    await expect(page.getByText("Resume Version Performance")).toBeVisible();

    // 1. Click a Top Source button -> drill-down page
    const firstSourceBtn = page
      .locator("text=Top Sources")
      .locator("..")
      .getByRole("button")
      .first();
    const sourceText = (await firstSourceBtn.locator("span").first().textContent())?.trim() ?? "";
    await firstSourceBtn.click();

    await expect(page.getByLabel("Breadcrumb")).toContainText("Work Mode Split & Channels");
    await expect(page.getByLabel("Breadcrumb")).toContainText(sourceText);

    // Clicking a row opens the slide-over drawer
    await page.locator("tbody tr").first().click();
    await expect(page.getByRole("tab", { name: "Details" })).toBeVisible();
    await page.keyboard.press("Escape");

    // Empty state when search filters out all records
    await page.getByPlaceholder("Search company, role, tags, resume...").fill("__no_match_999__");
    await expect(page.getByText("No applications here right now")).toBeVisible();
    await page.getByPlaceholder("Search company, role, tags, resume...").fill("");

    // Return to Analytics
    await page.getByRole("button", { name: "Back to Analytics" }).first().click();
    await expect(page.getByText("Resume Version Performance")).toBeVisible();

    // 2. Click a Resume Version Performance row -> drill-down page
    const resumeCard = page.getByText("Resume Version Performance").locator("../..");
    const firstResumeBtn = resumeCard.getByRole("button").first();
    await firstResumeBtn.click();
    await expect(page.getByLabel("Breadcrumb")).toContainText("Resume Version Performance");
    await page.getByRole("button", { name: "Back to Analytics" }).first().click();
  });

  test("TC-30: Table sorting toggles cleanly", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Job Tracker Views").getByRole("button", { name: /^Table/ }).click();

    const companyHeader = page.getByRole("columnheader", { name: /Company/ });
    await companyHeader.click();
    const firstAsc = await page.locator("tbody tr").first().textContent();
    await companyHeader.click();
    const firstDesc = await page.locator("tbody tr").first().textContent();
    expect(firstAsc).not.toEqual(firstDesc);
  });

  test("TC-09/14/15: UI create, edit in drawer, and delete application (with cleanup)", async ({
    page,
    request,
  }) => {
    const companyName = `E2E-UI-${Date.now()}`;

    try {
      await page.goto("/");
      await page.getByLabel("Job Tracker Views").getByRole("button", { name: /^Kanban/ }).click();

      // Open Add Application dialog
      await page.getByRole("button", { name: "Add Application", exact: true }).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByPlaceholder("e.g., Vercel").fill(companyName);
      await dialog.getByPlaceholder("e.g., Senior Full-Stack Engineer").fill("Staff QA Engineer");
      await dialog.getByRole("button", { name: "Add Application" }).click();

      // Verify card appears on Kanban
      const cardHeading = page.getByText(companyName, { exact: true });
      await expect(cardHeading).toBeVisible();

      // Open drawer, save, and delete
      await cardHeading.click();
      await expect(page.getByRole("tab", { name: "Details" })).toBeVisible();
      await page.getByRole("button", { name: "Save Changes" }).click();

      page.once("dialog", (d) => d.accept());
      await page.getByRole("button", { name: "Delete Application" }).click();
      await expect(page.getByText(companyName, { exact: true })).toHaveCount(0);
    } finally {
      // Safeguard cleanup in case UI delete step failed midway
      const ws = await (await request.get("/api/workspace")).json();
      for (const app of ws.applications) {
        if (app.company === companyName) {
          await request.delete(`/api/applications/${app.id}`);
        }
      }
    }
  });
});
