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
  await page.waitForLoadState("networkidle");
  console.log("Logged in URL:", page.url());

  const buttons = await page.locator("button").allInnerTexts();
  console.log("Buttons on /customer/today:", buttons.filter(b => b.trim().length > 0));

  const text = await page.locator("main").first().innerText();
  console.log("First main text:\n", text);

  // Check /join/DIP001
  const page2 = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page2.goto("http://localhost:3000/join/DIP001");
  await page2.waitForLoadState("networkidle");
  const joinText = await page2.locator("body").innerText();
  console.log("Join DIP001 text:\n", joinText.slice(0, 500));

  await browser.close();
}

run().catch(console.error);
