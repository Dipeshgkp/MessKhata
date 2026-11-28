import { chromium } from "playwright";

async function testRedirects() {
  console.log("=== STARTING ROOT REDIRECT VERIFICATION ===");
  const browser = await chromium.launch({ headless: true });

  // -------------------------------------------------------------
  // Test 1: Logged-Out Guest visiting "/"
  // -------------------------------------------------------------
  console.log("\n[Test 1] Logged-out guest visiting http://localhost:3000/ ...");
  const guestContext = await browser.newContext();
  const guestPage = await guestContext.newPage();
  await guestPage.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  console.log("Current URL:", guestPage.url());
  if (guestPage.url() !== "http://localhost:3000/") {
    throw new Error(`Expected guest to stay on http://localhost:3000/, but got ${guestPage.url()}`);
  }
  const hasJoinCard = await guestPage.locator("input[placeholder*='code' i], input[placeholder*='6-character' i]").isVisible();
  console.log("Guest sees Find & Join Mess card input:", hasJoinCard);
  await guestPage.close();
  await guestContext.close();

  // -------------------------------------------------------------
  // Test 2: Logged-in Owner visiting "/"
  // -------------------------------------------------------------
  console.log("\n[Test 2] Logged-in Owner visiting http://localhost:3000/ ...");
  const ownerContext = await browser.newContext();
  const ownerPage = await ownerContext.newPage();
  
  // Login as owner
  await ownerPage.goto("http://localhost:3000/login?role=owner&redirect=/owner/kitchen");
  await ownerPage.click('button:has-text("Password")');
  await ownerPage.fill('input[type="email"]', "owner.dipesh@messkhata.test");
  await ownerPage.fill('input[type="password"]', "MessKhata@2026");
  await ownerPage.click('button[type="submit"]:has-text("Sign In")');
  await ownerPage.waitForURL("**/owner/kitchen", { timeout: 15000 });
  await ownerPage.waitForLoadState("networkidle");
  console.log("Owner logged in, on:", ownerPage.url());

  // Now visit root "/"
  console.log("Navigating to http://localhost:3000/ ...");
  await ownerPage.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  console.log("Resulting URL after visiting /:", ownerPage.url());
  if (!ownerPage.url().includes("/owner/kitchen")) {
    throw new Error(`Expected owner to be redirected to /owner/kitchen, but got ${ownerPage.url()}`);
  }
  console.log("✅ PASS: Logged-in Owner visiting / auto-redirects to /owner/kitchen!");

  // Refresh /owner/kitchen
  console.log("Refreshing /owner/kitchen ...");
  await ownerPage.reload({ waitUntil: "networkidle" });
  console.log("Resulting URL after refresh:", ownerPage.url());
  if (!ownerPage.url().includes("/owner/kitchen")) {
    throw new Error(`Expected owner to remain on /owner/kitchen after reload, but got ${ownerPage.url()}`);
  }
  console.log("✅ PASS: Reloading /owner/kitchen stays on /owner/kitchen!");

  // Visit /?landing=true
  console.log("Owner visiting http://localhost:3000/?landing=true ...");
  await ownerPage.goto("http://localhost:3000/?landing=true", { waitUntil: "networkidle" });
  console.log("Resulting URL for ?landing=true:", ownerPage.url());
  if (!ownerPage.url().includes("landing=true")) {
    throw new Error(`Expected owner to view marketing page on ?landing=true, but got ${ownerPage.url()}`);
  }
  const kitchenBtn = await ownerPage.locator('a:has-text("Kitchen"), a:has-text("Open Kitchen Dashboard")').first().isVisible();
  console.log("Owner sees 'Open Kitchen Dashboard' button on marketing page:", kitchenBtn);
  console.log("✅ PASS: Owner can view public landing page when ?landing=true is requested!");

  await ownerPage.close();
  await ownerContext.close();

  // -------------------------------------------------------------
  // Test 3: Logged-in Student visiting "/"
  // -------------------------------------------------------------
  console.log("\n[Test 3] Logged-in Student visiting http://localhost:3000/ ...");
  const studentContext = await browser.newContext();
  const studentPage = await studentContext.newPage();

  // Login as student
  await studentPage.goto("http://localhost:3000/login?role=student&redirect=/customer/today");
  await studentPage.click('button:has-text("Password")');
  await studentPage.fill('input[type="email"]', "student1.dipesh@messkhata.test");
  await studentPage.fill('input[type="password"]', "Student@2026");
  await studentPage.click('button[type="submit"]:has-text("Sign In")');
  await studentPage.waitForURL("**/customer/today", { timeout: 15000 });
  await studentPage.waitForLoadState("networkidle");
  console.log("Student logged in, on:", studentPage.url());

  // Now visit root "/"
  console.log("Navigating to http://localhost:3000/ ...");
  await studentPage.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  console.log("Resulting URL after visiting /:", studentPage.url());
  if (!studentPage.url().includes("/customer/today")) {
    throw new Error(`Expected student to be redirected to /customer/today, but got ${studentPage.url()}`);
  }
  console.log("✅ PASS: Logged-in Student visiting / auto-redirects to /customer/today!");

  // Visit /?landing=true
  console.log("Student visiting http://localhost:3000/?landing=true ...");
  await studentPage.goto("http://localhost:3000/?landing=true", { waitUntil: "networkidle" });
  console.log("Resulting URL for ?landing=true:", studentPage.url());
  if (!studentPage.url().includes("landing=true")) {
    throw new Error(`Expected student to view marketing page on ?landing=true, but got ${studentPage.url()}`);
  }
  console.log("✅ PASS: Student can view public landing page when ?landing=true is requested!");

  await studentPage.close();
  await studentContext.close();

  await browser.close();
  console.log("\n🎉 ALL REDIRECT & REFRESH TESTS PASSED WITH 100% SUCCESS!");
}

testRedirects().catch((err) => {
  console.error(err);
  process.exit(1);
});
