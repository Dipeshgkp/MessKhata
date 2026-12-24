const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const RAW_DIR = path.join(__dirname, "../../raw-recordings");
if (!fs.existsSync(RAW_DIR)) {
  fs.mkdirSync(RAW_DIR, { recursive: true });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function loginStudent(page) {
  await page.goto("http://localhost:3000/login?role=student&redirect=/customer/today");
  await page.click('button:has-text("Password")');
  await page.fill('input[type="email"]', "student1.dipesh@messkhata.test");
  await page.fill('input[type="password"]', "Student@2026");
  await page.click('button[type="submit"]:has-text("Sign In")');
  await page.waitForURL("**/customer/today", { timeout: 15000 });
  await page.waitForLoadState("networkidle");
}

async function recordScene1() {
  console.log("\n--- RECORDING SCENE 1 (Join Mess -> Student Dashboard) ---");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    recordVideo: { dir: RAW_DIR, size: { width: 390, height: 844 } },
  });
  const page = await context.newPage();

  // 1. Visit /join/DIP001
  await page.goto("http://localhost:3000/join/DIP001");
  await page.waitForLoadState("networkidle");
  await sleep(2200);

  // Smooth scroll down to view slots & join form
  await page.evaluate(() => window.scrollBy({ top: 240, behavior: "smooth" }));
  await sleep(2000);

  // Now login into customer/today
  await page.goto("http://localhost:3000/login?role=student&redirect=/customer/today");
  await page.click('button:has-text("Password")');
  await page.fill('input[type="email"]', "student1.dipesh@messkhata.test");
  await page.fill('input[type="password"]', "Student@2026");
  await page.click('button[type="submit"]:has-text("Sign In")');
  await page.waitForURL("**/customer/today", { timeout: 15000 });
  await page.waitForLoadState("networkidle");

  await sleep(2200);

  const video = page.video();
  await page.close();
  await context.close();
  await browser.close();

  if (video) {
    const videoPath = await video.path();
    const dest = path.join(RAW_DIR, "student_scene1.webm");
    if (fs.existsSync(dest)) fs.unlinkSync(dest);
    fs.renameSync(videoPath, dest);
    console.log("Saved Scene 1 to:", dest);
  }
}

async function recordScene2() {
  console.log("\n--- RECORDING SCENE 2 (Today Menu & 1-Tap Skip Before Cutoff) ---");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    recordVideo: { dir: RAW_DIR, size: { width: 390, height: 844 } },
  });
  const page = await context.newPage();

  await loginStudent(page);
  await sleep(1500);

  // Smooth scroll down to Dinner Slot (which has the open cutoff: 6:00 PM IST)
  await page.evaluate(() => window.scrollBy({ top: 580, behavior: "smooth" }));
  await sleep(2000);

  // Locate Skip Dinner button
  const skipDinnerBtn = page.locator('button:has-text("Skip Dinner")');
  const undoDinnerBtn = page.locator('button:has-text("Undo Dinner Skip")');

  if (await skipDinnerBtn.isVisible()) {
    console.log("Clicking Skip Dinner (1-tap skip)...");
    await skipDinnerBtn.click();
    await sleep(3000);

    const newUndoBtn = page.locator('button:has-text("Undo Dinner Skip")');
    if (await newUndoBtn.isVisible()) {
      console.log("Clicking Undo Dinner Skip to restore...");
      await newUndoBtn.click();
      await sleep(2500);
    }
  } else if (await undoDinnerBtn.isVisible()) {
    console.log("Dinner was skipped, clicking Undo Dinner Skip...");
    await undoDinnerBtn.click();
    await sleep(2500);

    const newSkipBtn = page.locator('button:has-text("Skip Dinner")');
    if (await newSkipBtn.isVisible()) {
      console.log("Clicking Skip Dinner (1-tap skip)...");
      await newSkipBtn.click();
      await sleep(2500);
    }
  }

  await sleep(1500);

  const video = page.video();
  await page.close();
  await context.close();
  await browser.close();

  if (video) {
    const videoPath = await video.path();
    const dest = path.join(RAW_DIR, "student_scene2.webm");
    if (fs.existsSync(dest)) fs.unlinkSync(dest);
    fs.renameSync(videoPath, dest);
    console.log("Saved Scene 2 to:", dest);
  }
}

async function recordScene3() {
  console.log("\n--- RECORDING SCENE 3 (Dinner Special Dish Selection: Paneer vs Chicken) ---");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    recordVideo: { dir: RAW_DIR, size: { width: 390, height: 844 } },
  });
  const page = await context.newPage();

  await loginStudent(page);
  await sleep(1200);

  // Scroll down to Dinner Special Dish selector
  await page.evaluate(() => window.scrollBy({ top: 720, behavior: "smooth" }));
  await sleep(2000);

  // Locate Paneer and Chicken buttons
  const paneerBtn = page.locator('button:has-text("Paneer Special")');
  const chickenBtn = page.locator('button:has-text("Chicken Special")');

  console.log("Clicking Paneer Special (₹100)...");
  await paneerBtn.click();
  await sleep(3200);

  console.log("Clicking Chicken Special (₹120)...");
  await chickenBtn.click();
  await sleep(3200);

  // Hold view to display the Selected badge and bottom price tag
  await sleep(2200);

  const video = page.video();
  await page.close();
  await context.close();
  await browser.close();

  if (video) {
    const videoPath = await video.path();
    const dest = path.join(RAW_DIR, "student_scene3.webm");
    if (fs.existsSync(dest)) fs.unlinkSync(dest);
    fs.renameSync(videoPath, dest);
    console.log("Saved Scene 3 to:", dest);
  }
}

async function recordScene4() {
  console.log("\n--- RECORDING SCENE 4 (Vacation Pause & Calendar) ---");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    recordVideo: { dir: RAW_DIR, size: { width: 390, height: 844 } },
  });
  const page = await context.newPage();

  await loginStudent(page);
  await sleep(1000);

  // Scroll down to Vacation Pause button
  await page.evaluate(() => window.scrollBy({ top: 920, behavior: "smooth" }));
  await sleep(1500);

  const pauseBtn = page.locator('button:has-text("Going Home / Vacation Pause")');
  if (await pauseBtn.isVisible()) {
    console.log("Opening Vacation Pause drawer...");
    await pauseBtn.click();
    await sleep(2500);
  }

  // Navigate to Calendar
  console.log("Navigating to /customer/calendar...");
  await page.goto("http://localhost:3000/customer/calendar");
  await page.waitForLoadState("networkidle");
  await sleep(2000);

  // Scroll down calendar
  await page.evaluate(() => window.scrollBy({ top: 260, behavior: "smooth" }));
  await sleep(2500);

  const video = page.video();
  await page.close();
  await context.close();
  await browser.close();

  if (video) {
    const videoPath = await video.path();
    const dest = path.join(RAW_DIR, "student_scene4.webm");
    if (fs.existsSync(dest)) fs.unlinkSync(dest);
    fs.renameSync(videoPath, dest);
    console.log("Saved Scene 4 to:", dest);
  }
}

async function recordScene5() {
  console.log("\n--- RECORDING SCENE 5 (Itemized Passbook & Instant UPI) ---");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    recordVideo: { dir: RAW_DIR, size: { width: 390, height: 844 } },
  });
  const page = await context.newPage();

  await loginStudent(page);
  await sleep(1000);

  // Go to Passbook
  console.log("Navigating to /customer/passbook...");
  await page.goto("http://localhost:3000/customer/passbook");
  await page.waitForLoadState("networkidle");
  await sleep(2000);

  // Scroll down into ledger entries
  await page.evaluate(() => window.scrollBy({ top: 380, behavior: "smooth" }));
  await sleep(2400);

  // Scroll back to UPI payment card
  await page.evaluate(() => window.scrollBy({ top: -200, behavior: "smooth" }));
  await sleep(1400);

  // Click Show QR button
  const showQrBtn = page.locator('button:has-text("Show QR")');
  if (await showQrBtn.isVisible()) {
    console.log("Clicking Show QR button...");
    await showQrBtn.click();
    await sleep(3000);
  } else {
    const iPaidBtn = page.locator('button:has-text("I Have Paid")');
    if (await iPaidBtn.isVisible()) {
      console.log("Clicking I Have Paid button...");
      await iPaidBtn.click();
      await sleep(3000);
    }
  }

  await sleep(1500);

  const video = page.video();
  await page.close();
  await context.close();
  await browser.close();

  if (video) {
    const videoPath = await video.path();
    const dest = path.join(RAW_DIR, "student_scene5.webm");
    if (fs.existsSync(dest)) fs.unlinkSync(dest);
    fs.renameSync(videoPath, dest);
    console.log("Saved Scene 5 to:", dest);
  }
}

async function run() {
  await recordScene1();
  await recordScene2();
  await recordScene3();
  await recordScene4();
  await recordScene5();
  console.log("\nAll 5 Student Scenes recorded successfully!");
}

run().catch(console.error);
