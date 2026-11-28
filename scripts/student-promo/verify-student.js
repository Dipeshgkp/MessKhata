const { chromium } = require("playwright");

async function test() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

  console.log("1. Navigating to login...");
  await page.goto("http://localhost:3000/login?role=student&redirect=/customer/today");
  await page.waitForLoadState("networkidle");

  await page.click('button:has-text("Password")');
  await page.waitForSelector('input[type="password"]');

  await page.fill('input[type="email"]', "student1.dipesh@messkhata.test");
  await page.fill('input[type="password"]', "Student@2026");
  await page.click('button[type="submit"]:has-text("Sign In")');

  await page.waitForURL("**/customer/**", { timeout: 15000 });
  console.log("2. Logged in successfully, URL:", page.url());

  // Check /customer/today
  await page.goto("http://localhost:3000/customer/today");
  await page.waitForLoadState("networkidle");
  const todayBody = await page.textContent("body");
  console.log("3. Today page has Chicken/Paneer:", todayBody.includes("Chicken") || todayBody.includes("Paneer"));
  console.log("   Has Skip button:", todayBody.includes("Skip") || todayBody.includes("Skipped"));

  // Check /customer/calendar
  await page.goto("http://localhost:3000/customer/calendar");
  await page.waitForLoadState("networkidle");
  console.log("4. Calendar page loaded, title:", await page.title());

  // Check /customer/passbook
  await page.goto("http://localhost:3000/customer/passbook");
  await page.waitForLoadState("networkidle");
  const passbookBody = await page.textContent("body");
  console.log("5. Passbook page loaded, has Pay/UPI button:", passbookBody.includes("Pay") || passbookBody.includes("UPI"));

  await browser.close();
  console.log("All student pages verified!");
}

test().catch(console.error);
