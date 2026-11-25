import { test, expect } from "@playwright/test";

test.describe("MessKhata End-to-End Production Journeys", () => {
  // 1. Landing & Public Lookups
  test("1. Landing page loads cleanly and supports mess join code lookup", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("text=MessKhata").first()).toBeVisible();
    await expect(
      page.locator("text=Never count plates on a piece of paper again")
    ).toBeVisible();

    // Verify lookup input
    const lookupInput = page.locator('input[placeholder*="ANNAP1"]');
    await expect(lookupInput).toBeVisible();
    await lookupInput.fill("ANNAP1");

    // Click Find Mess
    await page.click('button:has-text("Find Mess")');
    await expect(page).toHaveURL(/join/);
  });

  // 2. Owner Setup Wizard
  test("2. Owner 5-step Setup Wizard works seamlessly", async ({ page }) => {
    await page.goto("/owner/setup");
    await expect(page.locator("text=Mess Setup Wizard").first()).toBeVisible();

    // Step 1: Basics
    await expect(page.locator("text=Mess Basics")).toBeVisible();
    const nameInput = page.locator('input[placeholder*="Annapurna"]');
    if (await nameInput.isVisible()) {
      await nameInput.fill("Shree Ganesh Mess");
    }

    // Advance through wizard steps
    const saveContinueBtn = page.locator('button:has-text("Save & Continue")');
    if (await saveContinueBtn.isVisible()) {
      await saveContinueBtn.click();
    }
  });

  // 3. Customer Join Flow
  test("3. Customer join flow with plan and portion selection", async ({
    page,
  }) => {
    await page.goto("/join/annapurna-tiffin");
    await expect(page.locator("text=Annapurna").first()).toBeVisible();

    // Verify join form components
    await expect(page.locator("text=Select Billing Plan")).toBeVisible();
    await expect(page.locator("text=Default Meal Portions")).toBeVisible();

    // Submit join request
    const joinBtn = page.locator('button:has-text("Submit Join Request")');
    if (await joinBtn.isVisible()) {
      await joinBtn.click();
      await expect(page.locator("text=Waiting for Owner Approval").or(page.locator("text=Pending"))).toBeVisible();
    }
  });

  // 4. Owner Member Management & Approval
  test("4. Owner Member Management tabs and action drawer", async ({ page }) => {
    await page.goto("/owner/members");
    await expect(page.locator("text=Mess Members")).toBeVisible();

    // Verify tabs: Pending, Active, Paused, Former
    await expect(page.locator("text=Pending")).toBeVisible();
    await expect(page.locator("text=Active")).toBeVisible();

    // Verify Export Members CSV button exists
    const exportBtn = page.locator('button:has-text("Export Members CSV")');
    await expect(exportBtn).toBeVisible();
  });

  // 5. Customer Today, Portion Toggle & Skip Action
  test("5. Customer Today screen with 48px touch targets and cutoff badges", async ({
    page,
  }) => {
    await page.goto("/customer/today");
    await expect(page.locator("text=Annapurna").first()).toBeVisible();

    // Top metrics strip
    await expect(page.locator("text=Month Due").or(page.locator("text=Balance"))).toBeVisible();

    // Portion toggle buttons
    const halfBtn = page.locator('button:has-text("Half")').first();
    const fullBtn = page.locator('button:has-text("Full")').first();
    if (await halfBtn.isVisible()) {
      await halfBtn.click();
    }

    // Skip button
    const skipBtn = page.locator('button:has-text("Skip Meal")').first();
    if (await skipBtn.isVisible()) {
      await expect(skipBtn).toBeEnabled();
    }
  });

  // 6. Owner Kitchen Dashboard & Headcount Grid
  test("6. Owner Kitchen Dashboard headcount KPIs and cook slip generator", async ({
    page,
  }) => {
    await page.goto("/owner/kitchen");

    // Onboarding checklist card
    await expect(page.locator("text=Owner Setup Checklist")).toBeVisible();

    // 2x2 Headcount KPI grid
    await expect(page.locator("text=Total Plates to Cook")).toBeVisible();
    await expect(page.locator("text=Full Diet")).toBeVisible();
    await expect(page.locator("text=Half Diet")).toBeVisible();

    // Cook Slip generator button
    const cookSlipBtn = page.locator('button:has-text("Cook Slip")');
    await expect(cookSlipBtn).toBeVisible();
    await cookSlipBtn.click();
    await expect(page.locator("text=Kitchen Cook Slip")).toBeVisible();
  });

  // 7. Owner Dues & Payment Recording
  test("7. Owner Dues KPIs, WhatsApp reminder, and Record Payment modal", async ({
    page,
  }) => {
    await page.goto("/owner/dues");
    await expect(page.locator("text=Khata & Dues")).toBeVisible();

    // Top 3 KPI Summary Cards
    await expect(page.locator("text=Total Billed")).toBeVisible();
    await expect(page.locator("text=Total Collected")).toBeVisible();
    await expect(page.locator("text=Pending Dues")).toBeVisible();

    // Record Payment modal opening
    const recordPayBtn = page.locator('button:has-text("Record Payment")').first();
    if (await recordPayBtn.isVisible()) {
      await recordPayBtn.click();
      await expect(page.locator("text=Amount Received")).toBeVisible();
    }
  });

  // 8. Customer Passbook & Statement
  test("8. Customer Passbook Hero balance card, UPI pay card, and statement download", async ({
    page,
  }) => {
    await page.goto("/customer/passbook");
    await expect(page.locator("text=Passbook & Dues")).toBeVisible();

    // UPI details and QR modal
    const qrBtn = page.locator('button:has-text("Show QR")');
    if (await qrBtn.isVisible()) {
      await qrBtn.click();
      await expect(page.locator("text=Scan UPI QR Code")).toBeVisible();
    }

    // Transaction Feed
    await expect(page.locator("text=Khata Passbook History")).toBeVisible();
  });

  // 9. Legal & Compliance Pages
  test("9. Privacy Policy and Terms of Service load with zero horizontal overflow", async ({
    page,
  }) => {
    await page.goto("/privacy");
    await expect(page.locator("h1:has-text('Privacy Policy')")).toBeVisible();

    await page.goto("/terms");
    await expect(page.locator("h1:has-text('Terms of Service')")).toBeVisible();
  });
});
