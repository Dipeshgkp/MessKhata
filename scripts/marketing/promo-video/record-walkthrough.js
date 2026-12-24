const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const BASE_URL = "http://localhost:3000";
const OUTPUT_DIR = path.join(__dirname, "../raw-recordings");
const AUTH_FILE = path.join(OUTPUT_DIR, "auth-state.json");

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function installMouseHelper(page) {
  await page.evaluate(() => {
    if (document.getElementById("pw-mouse-cursor")) return;
    const cursor = document.createElement("div");
    cursor.id = "pw-mouse-cursor";
    cursor.style.position = "fixed";
    cursor.style.top = "0px";
    cursor.style.left = "0px";
    cursor.style.width = "22px";
    cursor.style.height = "22px";
    cursor.style.backgroundColor = "rgba(15, 81, 50, 0.95)";
    cursor.style.border = "2.5px solid #FFFFFF";
    cursor.style.borderRadius = "50%";
    cursor.style.pointerEvents = "none";
    cursor.style.zIndex = "9999999";
    cursor.style.transition = "transform 0.12s ease-out, background-color 0.12s, width 0.12s, height 0.12s";
    cursor.style.transform = "translate(-50%, -50%)";
    cursor.style.boxShadow = "0 3px 12px rgba(0, 0, 0, 0.35)";
    document.body.appendChild(cursor);

    window.addEventListener("mousemove", (e) => {
      cursor.style.left = e.clientX + "px";
      cursor.style.top = e.clientY + "px";
    });
    window.addEventListener("mousedown", () => {
      cursor.style.transform = "translate(-50%, -50%) scale(0.75)";
      cursor.style.backgroundColor = "rgba(234, 179, 8, 0.95)";
    });
    window.addEventListener("mouseup", () => {
      cursor.style.transform = "translate(-50%, -50%) scale(1)";
      cursor.style.backgroundColor = "rgba(15, 81, 50, 0.95)";
    });
  });
}

async function smoothMove(page, targetX, targetY, steps = 25) {
  await page.mouse.move(targetX, targetY, { steps });
}

async function smoothScroll(page, targetY, durationMs = 1200) {
  await page.evaluate(
    ({ targetY, durationMs }) => {
      return new Promise((resolve) => {
        const startY = window.scrollY;
        const diff = targetY - startY;
        const startTime = performance.now();
        function step(now) {
          const elapsed = now - startTime;
          const progress = Math.min(elapsed / durationMs, 1);
          // easeInOutQuad
          const ease = progress < 0.5 ? 2 * progress * progress : -1 + (4 - 2 * progress) * progress;
          window.scrollTo(0, startY + diff * ease);
          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            resolve();
          }
        }
        requestAnimationFrame(step);
      });
    },
    { targetY, durationMs }
  );
  await sleep(durationMs + 100);
}

// -----------------------------------------------------------------
// SCENE 1: Landing & Instant Owner Login
// -----------------------------------------------------------------
async function recordScene1(browser) {
  console.log("--> Recording Scene 1: Landing & Login...");
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: { dir: OUTPUT_DIR, size: { width: 1920, height: 1080 } },
  });
  const page = await context.newPage();

  // 1. Open Homepage
  await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
  await installMouseHelper(page);
  await sleep(1000);

  // 2. Smoothly scroll hero to value proposition
  await smoothMove(page, 960, 450, 20);
  await smoothScroll(page, 450, 1200);
  await sleep(1200);

  // 3. Switch Language
  const langBtn = await page.locator("button:has-text('EN')").first();
  if (await langBtn.isVisible()) {
    const box = await langBtn.boundingBox();
    if (box) {
      await smoothMove(page, box.x + box.width / 2, box.y + box.height / 2, 20);
      await sleep(300);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await sleep(500);

      // Select Hindi
      const hiOpt = await page.locator("button:has-text('हिंदी')").first();
      if (await hiOpt.isVisible()) {
        const hiBox = await hiOpt.boundingBox();
        if (hiBox) {
          await smoothMove(page, hiBox.x + hiBox.width / 2, hiBox.y + hiBox.height / 2, 15);
          await sleep(200);
          await page.mouse.click(hiBox.x + hiBox.width / 2, hiBox.y + hiBox.height / 2);
          await sleep(800);
        }
      }

      // Switch back to English
      const hiBtn = await page.locator("button:has-text('HI')").first();
      if (await hiBtn.isVisible()) {
        const hBox = await hiBtn.boundingBox();
        if (hBox) {
          await page.mouse.click(hBox.x + hBox.width / 2, hBox.y + hBox.height / 2);
          await sleep(400);
          const enOpt = await page.locator("button:has-text('English')").first();
          if (await enOpt.isVisible()) {
            await enOpt.click();
            await sleep(500);
          }
        }
      }
    }
  }

  // 4. Navigate to Login
  await page.goto(`${BASE_URL}/login?role=owner`, { waitUntil: "networkidle" });
  await installMouseHelper(page);
  await sleep(500);

  // 5. Select Password Tab
  const pwTab = await page.locator('button:has-text("Password")').first();
  if (await pwTab.isVisible()) {
    const box = await pwTab.boundingBox();
    if (box) {
      await smoothMove(page, box.x + box.width / 2, box.y + box.height / 2, 15);
      await sleep(200);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await sleep(400);
    }
  }

  // 6. Type credentials
  const emailInput = page.locator('input[type="email"]');
  const emailBox = await emailInput.boundingBox();
  if (emailBox) {
    await smoothMove(page, emailBox.x + 80, emailBox.y + emailBox.height / 2, 15);
    await page.mouse.click(emailBox.x + 80, emailBox.y + emailBox.height / 2);
    await sleep(200);
    await page.keyboard.type("owner.dipesh@messkhata.test", { delay: 40 });
  }

  const pwInput = page.locator('input[type="password"]');
  const pwBox = await pwInput.boundingBox();
  if (pwBox) {
    await smoothMove(page, pwBox.x + 80, pwBox.y + pwBox.height / 2, 15);
    await page.mouse.click(pwBox.x + 80, pwBox.y + pwBox.height / 2);
    await sleep(200);
    await page.keyboard.type("MessKhata@2026", { delay: 45 });
  }

  // 7. Click Sign In
  const submitBtn = page.locator('button[type="submit"]:has-text("Sign In")');
  const btnBox = await submitBtn.boundingBox();
  if (btnBox) {
    await smoothMove(page, btnBox.x + btnBox.width / 2, btnBox.y + btnBox.height / 2, 15);
    await sleep(300);
    await page.mouse.click(btnBox.x + btnBox.width / 2, btnBox.y + btnBox.height / 2);
  }

  await page.waitForURL("**/owner/**", { timeout: 15000 });
  await installMouseHelper(page);
  await sleep(1500);

  // Save auth state for subsequent scenes
  await context.storageState({ path: AUTH_FILE });

  const video = page.video();
  await context.close();
  const videoPath = await video.path();
  const destPath = path.join(OUTPUT_DIR, "scene1_landing_login.webm");
  fs.copyFileSync(videoPath, destPath);
  console.log("Saved Scene 1:", destPath);
}

// -----------------------------------------------------------------
// SCENE 2: Live Kitchen Plate Count & Cook Slip
// -----------------------------------------------------------------
async function recordScene2(browser) {
  console.log("--> Recording Scene 2: Live Kitchen & Cook Slip...");
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    storageState: AUTH_FILE,
    recordVideo: { dir: OUTPUT_DIR, size: { width: 1920, height: 1080 } },
  });
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/owner/kitchen`, { waitUntil: "networkidle" });
  await installMouseHelper(page);
  await sleep(1000);

  // 1. Highlight Dinner / Lunch switchers
  const tabs = page.locator("button:has-text('Lunch'), button:has-text('Dinner')");
  if ((await tabs.count()) > 0) {
    const firstTab = tabs.first();
    const box = await firstTab.boundingBox();
    if (box) {
      await smoothMove(page, box.x + box.width / 2, box.y + box.height / 2, 20);
      await sleep(800);
    }
  }

  // 2. Smoothly scroll down to Headcount Breakdown cards
  await smoothScroll(page, 320, 1000);
  await sleep(1500);

  // 3. Highlight Skipped Tab
  const skippedBtn = page.locator("button:has-text('Skipped'), [role='tab']:has-text('Skipped')").first();
  if (await skippedBtn.isVisible()) {
    const sBox = await skippedBtn.boundingBox();
    if (sBox) {
      await smoothMove(page, sBox.x + sBox.width / 2, sBox.y + sBox.height / 2, 20);
      await sleep(300);
      await page.mouse.click(sBox.x + sBox.width / 2, sBox.y + sBox.height / 2);
      await sleep(1200);
    }
  }

  // Switch back to Taking Food
  const takingFoodBtn = page.locator("button:has-text('Taking Food'), [role='tab']:has-text('Taking Food')").first();
  if (await takingFoodBtn.isVisible()) {
    const tfBox = await takingFoodBtn.boundingBox();
    if (tfBox) {
      await smoothMove(page, tfBox.x + tfBox.width / 2, tfBox.y + tfBox.height / 2, 15);
      await page.mouse.click(tfBox.x + tfBox.width / 2, tfBox.y + tfBox.height / 2);
      await sleep(1000);
    }
  }

  // 4. Scroll back up and click Cook Slip
  await smoothScroll(page, 0, 800);
  await sleep(400);

  const cookSlipBtn = page.locator("button:has-text('Cook Slip')").first();
  if (await cookSlipBtn.isVisible()) {
    const csBox = await cookSlipBtn.boundingBox();
    if (csBox) {
      await smoothMove(page, csBox.x + csBox.width / 2, csBox.y + csBox.height / 2, 20);
      await sleep(400);
      await page.mouse.click(csBox.x + csBox.width / 2, csBox.y + csBox.height / 2);
      await sleep(2500); // Pause on Cook Slip modal so viewer reads breakdown
    }
  }

  // Close Cook Slip
  const closeBtn = page.locator("button:has-text('Close'), button[aria-label='Close'], button:has-text('Done')").first();
  if (await closeBtn.isVisible()) {
    const cBox = await closeBtn.boundingBox();
    if (cBox) {
      await smoothMove(page, cBox.x + cBox.width / 2, cBox.y + cBox.height / 2, 15);
      await page.mouse.click(cBox.x + cBox.width / 2, cBox.y + cBox.height / 2);
      await sleep(1000);
    }
  } else {
    // Escape
    await page.keyboard.press("Escape");
    await sleep(1000);
  }

  const video = page.video();
  await context.close();
  const videoPath = await video.path();
  const destPath = path.join(OUTPUT_DIR, "scene2_kitchen_platecount.webm");
  fs.copyFileSync(videoPath, destPath);
  console.log("Saved Scene 2:", destPath);
}

// -----------------------------------------------------------------
// SCENE 3: Publishing Menu & Paneer / Chicken Special Pricing
// -----------------------------------------------------------------
async function recordScene3(browser) {
  console.log("--> Recording Scene 3: Publishing Menu & Special Rates...");
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    storageState: AUTH_FILE,
    recordVideo: { dir: OUTPUT_DIR, size: { width: 1920, height: 1080 } },
  });
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/owner/menu`, { waitUntil: "networkidle" });
  await installMouseHelper(page);
  await sleep(1000);

  // 1. Scroll to today's active menu card
  await smoothScroll(page, 280, 1000);
  await sleep(1200);

  // 2. Showcase Special Pricing Toggles (Paneer & Chicken)
  const paneerLabel = page.locator("text=Paneer Special, text=Paneer").first();
  if (await paneerLabel.isVisible()) {
    const pBox = await paneerLabel.boundingBox();
    if (pBox) {
      await smoothMove(page, pBox.x + pBox.width / 2, pBox.y + pBox.height / 2, 20);
      await sleep(800);
    }
  }

  const chickenLabel = page.locator("text=Chicken Special, text=Chicken").first();
  if (await chickenLabel.isVisible()) {
    const cBox = await chickenLabel.boundingBox();
    if (cBox) {
      await smoothMove(page, cBox.x + cBox.width / 2, cBox.y + cBox.height / 2, 20);
      await sleep(800);
    }
  }

  // 3. Highlight editable price input
  const priceInput = page.locator("input[type='number']").first();
  if (await priceInput.isVisible()) {
    const piBox = await priceInput.boundingBox();
    if (piBox) {
      await smoothMove(page, piBox.x + piBox.width / 2, piBox.y + piBox.height / 2, 15);
      await page.mouse.click(piBox.x + piBox.width / 2, piBox.y + piBox.height / 2);
      await sleep(800);
    }
  }

  // 4. Click Publish Menu
  const publishBtn = page.locator("button:has-text('Publish Menu'), button:has-text('Publish Today'), button:has-text('Save Menu')").first();
  if (await publishBtn.isVisible()) {
    const pubBox = await publishBtn.boundingBox();
    if (pubBox) {
      await smoothMove(page, pubBox.x + pubBox.width / 2, pubBox.y + pubBox.height / 2, 20);
      await sleep(400);
      await page.mouse.click(pubBox.x + pubBox.width / 2, pubBox.y + pubBox.height / 2);
      await sleep(2500); // Pause on success feedback
    }
  } else {
    await sleep(2000);
  }

  const video = page.video();
  await context.close();
  const videoPath = await video.path();
  const destPath = path.join(OUTPUT_DIR, "scene3_menu_special.webm");
  fs.copyFileSync(videoPath, destPath);
  console.log("Saved Scene 3:", destPath);
}

// -----------------------------------------------------------------
// SCENE 4: 1-Tap Member Approvals & QR Standee
// -----------------------------------------------------------------
async function recordScene4(browser) {
  console.log("--> Recording Scene 4: Members & QR Standee...");
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    storageState: AUTH_FILE,
    recordVideo: { dir: OUTPUT_DIR, size: { width: 1920, height: 1080 } },
  });
  const page = await context.newPage();

  // 1. Members Page
  await page.goto(`${BASE_URL}/owner/members`, { waitUntil: "networkidle" });
  await installMouseHelper(page);
  await sleep(1000);

  // Smooth scroll through student list
  await smoothScroll(page, 300, 1000);
  await sleep(1200);

  // Hover over student row controls
  const memberAction = page.locator("button:has-text('Pause'), button:has-text('Details'), a:has-text('View')").first();
  if (await memberAction.isVisible()) {
    const maBox = await memberAction.boundingBox();
    if (maBox) {
      await smoothMove(page, maBox.x + maBox.width / 2, maBox.y + maBox.height / 2, 20);
      await sleep(1000);
    }
  }

  // 2. Standee Page
  await page.goto(`${BASE_URL}/owner/standee`, { waitUntil: "networkidle" });
  await installMouseHelper(page);
  await sleep(800);

  // Smooth scroll to showcase QR code & Join Code DIP001
  await smoothScroll(page, 200, 1000);
  await sleep(2000);

  const video = page.video();
  await context.close();
  const videoPath = await video.path();
  const destPath = path.join(OUTPUT_DIR, "scene4_members_standee.webm");
  fs.copyFileSync(videoPath, destPath);
  console.log("Saved Scene 4:", destPath);
}

// -----------------------------------------------------------------
// SCENE 5: Automatic Monthly Khata & UPI Dues
// -----------------------------------------------------------------
async function recordScene5(browser) {
  console.log("--> Recording Scene 5: Automatic Monthly Khata & Dues...");
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    storageState: AUTH_FILE,
    recordVideo: { dir: OUTPUT_DIR, size: { width: 1920, height: 1080 } },
  });
  const page = await context.newPage();

  await page.goto(`${BASE_URL}/owner/dues`, { waitUntil: "networkidle" });
  await installMouseHelper(page);
  await sleep(1200);

  // 1. Highlight Top Ledger Stats Cards
  await smoothMove(page, 500, 260, 20);
  await sleep(1000);
  await smoothMove(page, 960, 260, 20);
  await sleep(1000);

  // 2. Scroll down to dues table
  await smoothScroll(page, 380, 1200);
  await sleep(1200);

  // 3. Highlight 1-Tap WhatsApp Reminder button
  const reminderBtn = page.locator("button:has-text('WhatsApp'), button:has-text('Reminder'), a:has-text('WhatsApp')").first();
  if (await reminderBtn.isVisible()) {
    const rBox = await reminderBtn.boundingBox();
    if (rBox) {
      await smoothMove(page, rBox.x + rBox.width / 2, rBox.y + rBox.height / 2, 20);
      await sleep(1500);
    }
  }

  await sleep(1500);

  const video = page.video();
  await context.close();
  const videoPath = await video.path();
  const destPath = path.join(OUTPUT_DIR, "scene5_dues_khata.webm");
  fs.copyFileSync(videoPath, destPath);
  console.log("Saved Scene 5:", destPath);
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  try {
    await recordScene1(browser);
    await recordScene2(browser);
    await recordScene3(browser);
    await recordScene4(browser);
    await recordScene5(browser);
    console.log("All 5 walkthrough scenes recorded successfully!");
  } finally {
    await browser.close();
  }
}

main().catch(console.error);
