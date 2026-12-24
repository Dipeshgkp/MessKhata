const { chromium } = require("playwright");

async function run() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto("http://localhost:3000/login?role=student&redirect=/customer/today");
  await page.click('button:has-text("Password")');
  await page.fill('input[type="email"]', "student1.dipesh@messkhata.test");
  await page.fill('input[type="password"]', "Student@2026");
  await page.click('button[type="submit"]:has-text("Sign In")');
  await page.waitForURL("**/customer/today", { timeout: 10000 });

  await page.goto("http://localhost:3000/customer/calendar");
  await page.waitForLoadState("networkidle");
  const calText = await page.locator("main").first().innerText();
  console.log("Calendar text snippet:\n", calText.slice(0, 300));

  await page.goto("http://localhost:3000/customer/passbook");
  await page.waitForLoadState("networkidle");
  const pbText = await page.locator("main").first().innerText();
  console.log("Passbook text snippet:\n", pbText.slice(0, 300));

  const passbookButtons = await page.locator("button").allInnerTexts();
  console.log("Passbook buttons:", passbookButtons.filter(b => b.trim().length > 0));

  await browser.close();
}

run().catch(console.error);
