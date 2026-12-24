const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const OUTPUT_DIR = path.join(__dirname, "../../raw-recordings");
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const scenesData = [
  {
    num: "1",
    file: "student_overlay_1.png",
    step: "STEP 1 • DISCOVERY & JOIN",
    headline: "Join Your Mess in 10 Seconds",
    bullets: [
      "Scan QR or enter 6-digit mess code (e.g. DIP001)",
      "View live meal timings, weekly plans & plate rates",
      "Instant 1-tap request directly to the mess owner",
    ],
    rightTitle: "Zero App Download Required",
    rightStat: "10s",
    rightLabel: "Instant Onboarding",
    rightDesc: "Works flawlessly in Chrome & Safari on any Android or iPhone.",
    bottomCallout: "1. Join Your Mess Instantly with a 6-Digit Code",
  },
  {
    num: "2",
    file: "student_overlay_2.png",
    step: "STEP 2 • CUTOFF COUNTDOWN & 1-TAP SKIP",
    headline: "Skip Any Meal Before Cutoff",
    bullets: [
      "Live countdown timer warns you before kitchen cutoff",
      "Tap 'Skip' to instantly credit back your plate (₹0 billed)",
      "Undo anytime before cutoff if your plans change",
    ],
    rightTitle: "Save Money Every Month",
    rightStat: "₹1,200+",
    rightLabel: "Average Student Savings",
    rightDesc: "Never pay for meals you miss during college events or outings.",
    bottomCallout: "2. Skip Any Meal Before Cutoff — ₹0 Charged",
  },
  {
    num: "3",
    file: "student_overlay_3.png",
    step: "STEP 3 • SPECIAL DISH SELECTION",
    headline: "Pick Paneer or Chicken Specials",
    bullets: [
      "Half/Full buttons hide automatically on special feast days",
      "Select Paneer Special (₹100) or Chicken Special (₹120)",
      "Kitchen prepares the exact plate count with zero waste",
    ],
    rightTitle: "Fair & Transparent Pricing",
    rightStat: "100%",
    rightLabel: "Accurate Kitchen Sync",
    rightDesc: "Exact plates synced live to the cook's preparation slip.",
    bottomCallout: "3. Pick Paneer or Chicken on Special Days",
  },
  {
    num: "4",
    file: "student_overlay_4.png",
    step: "STEP 4 • VACATION PAUSE & CALENDAR",
    headline: "Pause Meals for Vacations & Exams",
    bullets: [
      "1-tap 'Going Home' mode pauses all daily meals instantly",
      "Pick your departure & return dates in seconds",
      "Visual color-coded monthly attendance & holiday calendar",
    ],
    rightTitle: "Automated Daily Khata",
    rightStat: "0 Disagreements",
    rightLabel: "Complete Peace of Mind",
    rightDesc: "Billing automatically pauses and resumes when you return.",
    bottomCallout: "4. Pause Meals Easily During Exams & Holidays",
  },
  {
    num: "5",
    file: "student_overlay_5.png",
    step: "STEP 5 • TRANSPARENT PASSBOOK & UPI",
    headline: "Every Plate & Rupee Tracked",
    bullets: [
      "Itemized passbook shows dates, thalis, specials & ₹0 skips",
      "Pay dues directly via UPI QR code or VPA",
      "Instant 'I Have Paid' proof notification sent to owner",
    ],
    rightTitle: "Clear Digital Register",
    rightStat: "₹0",
    rightLabel: "Hidden Fees or Confusion",
    rightDesc: "Download statement CSV anytime for complete expense tracking.",
    bottomCallout: "5. Every Plate & Rupee Tracked in Your Passbook",
  },
];

async function generate() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  // 1. Studio Background
  console.log("Generating student_studio_bg.png...");
  const studioBgHtml = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; }
      body {
        width: 1920px;
        height: 1080px;
        background: radial-gradient(circle at 50% 45%, #0B2518 0%, #061A10 50%, #030D08 100%);
        color: white;
        position: relative;
        overflow: hidden;
      }
      .grid-dots {
        position: absolute;
        inset: 0;
        background-image: radial-gradient(rgba(16, 185, 129, 0.15) 1.5px, transparent 1.5px);
        background-size: 32px 32px;
      }
      .glow-center {
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        width: 750px;
        height: 1000px;
        background: radial-gradient(circle, rgba(16, 185, 129, 0.18) 0%, rgba(15, 81, 50, 0.08) 50%, transparent 75%);
        filter: blur(40px);
      }
      .top-branding {
        position: absolute;
        top: 26px;
        left: 70px;
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 20px;
        font-weight: 800;
        letter-spacing: -0.5px;
      }
      .logo-icon {
        width: 32px;
        height: 32px;
        background: #10B981;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 900;
        color: #030D08;
        font-size: 18px;
      }
      .top-tag {
        font-size: 13px;
        font-weight: 700;
        text-transform: uppercase;
        background: rgba(16, 185, 129, 0.15);
        color: #6EE7B7;
        padding: 4px 12px;
        border-radius: 9999px;
        border: 1px solid rgba(16, 185, 129, 0.3);
      }
    </style>
  </head>
  <body>
    <div class="grid-dots"></div>
    <div class="glow-center"></div>
    <div class="top-branding">
      <div class="logo-icon">M</div>
      <div>MessKhata</div>
      <div class="top-tag">Student Experience Tour</div>
    </div>
  </body>
  </html>
  `;
  await page.setContent(studioBgHtml);
  await page.screenshot({ path: path.join(OUTPUT_DIR, "student_studio_bg.png") });

  // 2. Intro Card (1920x1080)
  console.log("Generating student_intro_card.png...");
  const introHtml = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; }
      body {
        width: 1920px;
        height: 1080px;
        background: radial-gradient(circle at 50% 45%, #064E3B 0%, #062F24 50%, #021712 100%);
        color: white;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        position: relative;
        overflow: hidden;
      }
      .grid-dots {
        position: absolute;
        inset: 0;
        background-image: radial-gradient(rgba(52, 211, 153, 0.15) 1.5px, transparent 1.5px);
        background-size: 36px 36px;
      }
      .content {
        position: relative;
        z-index: 10;
        text-align: center;
        max-width: 1400px;
        padding: 40px;
      }
      .badge {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        background: rgba(16, 185, 129, 0.15);
        border: 1.5px solid rgba(167, 243, 208, 0.4);
        padding: 10px 24px;
        border-radius: 9999px;
        font-size: 18px;
        font-weight: 700;
        color: #A7F3D0;
        letter-spacing: 1.5px;
        text-transform: uppercase;
        margin-bottom: 28px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
      }
      .badge-dot {
        width: 10px;
        height: 10px;
        background: #10B981;
        border-radius: 50%;
        box-shadow: 0 0 12px #10B981;
      }
      h1 {
        font-size: 68px;
        font-weight: 900;
        letter-spacing: -1.5px;
        line-height: 1.15;
        margin-bottom: 20px;
      }
      h1 span {
        color: #34D399;
      }
      p.subtitle {
        font-size: 30px;
        font-weight: 600;
        color: #E2E8F0;
        margin-bottom: 38px;
        line-height: 1.4;
      }
      .features {
        display: inline-flex;
        gap: 20px;
        margin-top: 10px;
      }
      .feature-pill {
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(167, 243, 208, 0.25);
        padding: 14px 28px;
        border-radius: 14px;
        font-size: 20px;
        font-weight: 600;
        color: #F8FAFC;
        backdrop-filter: blur(8px);
      }
      .footer-brand {
        position: absolute;
        bottom: 45px;
        font-size: 19px;
        font-weight: 600;
        color: rgba(255, 255, 255, 0.6);
        letter-spacing: 0.5px;
      }
    </style>
  </head>
  <body>
    <div class="grid-dots"></div>
    <div class="content">
      <div class="badge">
        <div class="badge-dot"></div>
        Student Walkthrough &amp; Features
      </div>
      <h1>MessKhata for Students —<br><span>Eat Smart, Pay Only For What You Eat</span></h1>
      <p class="subtitle">1-Tap Meal Skip • Special Dish Choice • Transparent Passbook</p>
      <div class="features">
        <div class="feature-pill">⚡ 1-Tap Skip Before Cutoff</div>
        <div class="feature-pill">🍗 Paneer / Chicken Choice</div>
        <div class="feature-pill">📱 Direct UPI QR Pay</div>
      </div>
    </div>
    <div class="footer-brand">Made for Indian College Students &amp; Hostelers</div>
  </body>
  </html>
  `;
  await page.setContent(introHtml);
  await page.screenshot({ path: path.join(OUTPUT_DIR, "student_intro_card.png") });

  // 3. Outro Card (1920x1080)
  console.log("Generating student_outro_card.png...");
  const outroHtml = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; }
      body {
        width: 1920px;
        height: 1080px;
        background: radial-gradient(circle at 50% 50%, #064E3B 0%, #062F24 50%, #021712 100%);
        color: white;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        position: relative;
        overflow: hidden;
      }
      .grid-dots {
        position: absolute;
        inset: 0;
        background-image: radial-gradient(rgba(52, 211, 153, 0.15) 1.5px, transparent 1.5px);
        background-size: 36px 36px;
      }
      .content {
        position: relative;
        z-index: 10;
        text-align: center;
        max-width: 1400px;
        padding: 40px;
      }
      .cta-badge {
        display: inline-block;
        background: rgba(16, 185, 129, 0.2);
        border: 1px solid rgba(167, 243, 208, 0.4);
        padding: 10px 26px;
        border-radius: 9999px;
        font-size: 18px;
        font-weight: 700;
        color: #A7F3D0;
        letter-spacing: 1px;
        text-transform: uppercase;
        margin-bottom: 24px;
      }
      h1 {
        font-size: 64px;
        font-weight: 900;
        letter-spacing: -1.5px;
        line-height: 1.2;
        margin-bottom: 20px;
      }
      h1 span {
        color: #34D399;
      }
      p.subtitle {
        font-size: 28px;
        font-weight: 600;
        color: #E2E8F0;
        margin-bottom: 40px;
      }
      .url-pill {
        display: inline-flex;
        align-items: center;
        gap: 14px;
        background: #10B981;
        color: #022C22;
        padding: 18px 46px;
        border-radius: 9999px;
        font-size: 30px;
        font-weight: 900;
        letter-spacing: 0.5px;
        box-shadow: 0 10px 40px rgba(16, 185, 129, 0.5);
      }
      .footer-brand {
        position: absolute;
        bottom: 45px;
        font-size: 18px;
        font-weight: 600;
        color: rgba(255, 255, 255, 0.6);
      }
    </style>
  </head>
  <body>
    <div class="grid-dots"></div>
    <div class="content">
      <div class="cta-badge">No More Khata Disputes</div>
      <h1>Ask Your Mess Owner for<br><span>MessKhata Today</span></h1>
      <p class="subtitle">Fair billing, transparent registers &amp; 1-tap UPI payments.</p>
      <div class="url-pill">
        🌐 messkhata.vercel.app
      </div>
    </div>
    <div class="footer-brand">MessKhata • Built for Students &amp; Mess Owners</div>
  </body>
  </html>
  `;
  await page.setContent(outroHtml);
  await page.screenshot({ path: path.join(OUTPUT_DIR, "student_outro_card.png") });

  // 4. Scene Overlays (Phone Mockup Bezel + Left Card + Right Card + Bottom Pill)
  for (const s of scenesData) {
    console.log(`Generating ${s.file}...`);
    const overlayHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; }
        body {
          width: 1920px;
          height: 1080px;
          background: transparent;
          position: relative;
          overflow: hidden;
        }

        /* PHONE FRAME MOCKUP (Overlaid precisely at X=750, Y=70, W=420, H=910) */
        .phone-mockup-frame {
          position: absolute;
          left: 742px;
          top: 62px;
          width: 436px;
          height: 926px;
          border-radius: 46px;
          border: 8px solid #1E293B;
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.1);
          pointer-events: none;
          z-index: 10;
        }
        .phone-notch {
          position: absolute;
          top: 76px;
          left: 50%;
          transform: translateX(-50%);
          width: 104px;
          height: 24px;
          background: #020617;
          border-radius: 20px;
          z-index: 20;
          box-shadow: 0 2px 8px rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: flex-end;
          padding-right: 12px;
        }
        .camera-lens {
          width: 8px;
          height: 8px;
          background: #1E293B;
          border-radius: 50%;
        }

        /* LEFT FLANK INFO CARD */
        .left-card {
          position: absolute;
          left: 70px;
          top: 130px;
          width: 610px;
          background: rgba(15, 23, 42, 0.85);
          border: 1.5px solid rgba(16, 185, 129, 0.35);
          border-radius: 24px;
          padding: 38px 40px;
          backdrop-filter: blur(16px);
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.5);
        }
        .step-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(16, 185, 129, 0.2);
          color: #34D399;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 1px;
          padding: 6px 14px;
          border-radius: 9999px;
          border: 1px solid rgba(52, 211, 153, 0.3);
          margin-bottom: 18px;
        }
        .headline {
          font-size: 34px;
          font-weight: 900;
          color: #FFFFFF;
          line-height: 1.25;
          letter-spacing: -0.8px;
          margin-bottom: 24px;
        }
        .bullet-list {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .bullet-item {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          font-size: 18px;
          font-weight: 600;
          color: #CBD5E1;
          line-height: 1.45;
        }
        .bullet-icon {
          width: 24px;
          height: 24px;
          min-width: 24px;
          border-radius: 50%;
          background: rgba(16, 185, 129, 0.25);
          color: #34D399;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          font-weight: 900;
          margin-top: 2px;
        }

        /* RIGHT FLANK STAT CARD */
        .right-card {
          position: absolute;
          right: 70px;
          top: 190px;
          width: 610px;
          background: rgba(15, 23, 42, 0.85);
          border: 1.5px solid rgba(56, 189, 248, 0.3);
          border-radius: 24px;
          padding: 38px 40px;
          backdrop-filter: blur(16px);
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.5);
        }
        .right-title {
          font-size: 20px;
          font-weight: 800;
          color: #94A3B8;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 16px;
        }
        .stat-number {
          font-size: 52px;
          font-weight: 900;
          color: #38BDF8;
          letter-spacing: -1.5px;
          line-height: 1.1;
        }
        .stat-label {
          font-size: 18px;
          font-weight: 700;
          color: #E2E8F0;
          margin-top: 4px;
          margin-bottom: 16px;
        }
        .stat-desc {
          font-size: 17px;
          font-weight: 500;
          color: #94A3B8;
          line-height: 1.45;
          padding-top: 14px;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
        }

        /* LOWER THIRD BOTTOM CALLOUT PILL */
        .bottom-pill {
          position: absolute;
          bottom: 24px;
          left: 50%;
          transform: translateX(-50%);
          display: inline-flex;
          align-items: center;
          gap: 16px;
          background: rgba(15, 81, 50, 0.95);
          border: 1.5px solid rgba(52, 211, 153, 0.5);
          padding: 12px 34px;
          border-radius: 9999px;
          box-shadow: 0 12px 36px rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(14px);
          z-index: 30;
        }
        .pill-num {
          background: #34D399;
          color: #064E3B;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          font-weight: 900;
        }
        .pill-text {
          color: #FFFFFF;
          font-size: 21px;
          font-weight: 700;
          letter-spacing: -0.2px;
        }
      </style>
    </head>
    <body>
      <!-- Bezel Frame -->
      <div class="phone-mockup-frame"></div>
      <div class="phone-notch">
        <div class="camera-lens"></div>
      </div>

      <!-- Left Card -->
      <div class="left-card">
        <div class="step-badge">${s.step}</div>
        <div class="headline">${s.headline}</div>
        <ul class="bullet-list">
          ${s.bullets.map((b) => `<li class="bullet-item"><div class="bullet-icon">✓</div><div>${b}</div></li>`).join("")}
        </ul>
      </div>

      <!-- Right Card -->
      <div class="right-card">
        <div class="right-title">${s.rightTitle}</div>
        <div class="stat-number">${s.rightStat}</div>
        <div class="stat-label">${s.rightLabel}</div>
        <div class="stat-desc">${s.rightDesc}</div>
      </div>

      <!-- Bottom Pill -->
      <div class="bottom-pill">
        <div class="pill-num">${s.num}</div>
        <div class="pill-text">${s.bottomCallout}</div>
      </div>
    </body>
    </html>
    `;

    await page.setContent(overlayHtml);
    await page.screenshot({ path: path.join(OUTPUT_DIR, s.file), omitBackground: true });
  }

  await browser.close();
  console.log("All title cards, studio background, and overlays generated successfully!");
}

generate().catch(console.error);
