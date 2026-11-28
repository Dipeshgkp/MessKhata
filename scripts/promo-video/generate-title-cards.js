const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

async function generateCards() {
  const outputDir = path.join(__dirname, "../raw-recordings");
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  // 1. Intro Card HTML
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
        background: radial-gradient(circle at 50% 40%, #157347 0%, #0F5132 45%, #082F1D 100%);
        color: white;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        position: relative;
        overflow: hidden;
      }
      .grid-bg {
        position: absolute;
        inset: 0;
        background-image: radial-gradient(rgba(255, 255, 255, 0.08) 1.5px, transparent 1.5px);
        background-size: 36px 36px;
        opacity: 0.6;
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
        background: rgba(255, 255, 255, 0.12);
        border: 1.5px solid rgba(167, 243, 208, 0.4);
        padding: 10px 24px;
        border-radius: 9999px;
        font-size: 18px;
        font-weight: 700;
        color: #A7F3D0;
        letter-spacing: 1px;
        text-transform: uppercase;
        margin-bottom: 28px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
      }
      .badge-dot {
        width: 10px;
        height: 10px;
        background: #10B981;
        border-radius: 50%;
        box-shadow: 0 0 12px #10B981;
      }
      h1 {
        font-size: 64px;
        font-weight: 900;
        letter-spacing: -1.5px;
        line-height: 1.15;
        margin-bottom: 24px;
        text-shadow: 0 4px 30px rgba(0, 0, 0, 0.4);
      }
      h1 span {
        color: #A7F3D0;
      }
      p.subtitle {
        font-size: 30px;
        font-weight: 600;
        color: #E2E8F0;
        margin-bottom: 36px;
        line-height: 1.4;
      }
      .features {
        display: inline-flex;
        gap: 24px;
        margin-top: 10px;
      }
      .feature-pill {
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.15);
        padding: 12px 28px;
        border-radius: 14px;
        font-size: 20px;
        font-weight: 600;
        color: #F8FAFC;
        backdrop-filter: blur(8px);
      }
      .footer-brand {
        position: absolute;
        bottom: 50px;
        font-size: 20px;
        font-weight: 600;
        color: rgba(255, 255, 255, 0.6);
        letter-spacing: 0.5px;
      }
    </style>
  </head>
  <body>
    <div class="grid-bg"></div>
    <div class="content">
      <div class="badge">
        <div class="badge-dot"></div>
        Owner Walkthrough &amp; Product Tour
      </div>
      <h1>MessKhata — <span>Smart Digital Khata</span><br>for Mess &amp; Tiffin Owners</h1>
      <p class="subtitle">Exact Plate Counts • Zero Billing Confusion • 1-Tap WhatsApp Cook Slip</p>
      <div class="features">
        <div class="feature-pill">🇬🇧 English</div>
        <div class="feature-pill">🇮🇳 हिंदी</div>
        <div class="feature-pill">🚩 मराठी</div>
      </div>
    </div>
    <div class="footer-brand">Made with ❤️ for Indian Mess Communities</div>
  </body>
  </html>
  `;

  await page.setContent(introHtml);
  await page.screenshot({ path: path.join(outputDir, "intro_card.png") });
  console.log("Generated intro_card.png");

  // 2. Outro Card HTML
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
        background: radial-gradient(circle at 50% 50%, #157347 0%, #0F5132 45%, #082F1D 100%);
        color: white;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        position: relative;
        overflow: hidden;
      }
      .grid-bg {
        position: absolute;
        inset: 0;
        background-image: radial-gradient(rgba(255, 255, 255, 0.08) 1.5px, transparent 1.5px);
        background-size: 36px 36px;
        opacity: 0.6;
      }
      .content {
        position: relative;
        z-index: 10;
        text-align: center;
        max-width: 1300px;
        padding: 40px;
      }
      .brand-icon {
        width: 88px;
        height: 88px;
        background: #A7F3D0;
        border-radius: 24px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 48px;
        margin-bottom: 28px;
        box-shadow: 0 8px 32px rgba(16, 185, 129, 0.35);
      }
      h1 {
        font-size: 64px;
        font-weight: 900;
        letter-spacing: -1.5px;
        line-height: 1.15;
        margin-bottom: 20px;
      }
      h1 span {
        color: #A7F3D0;
      }
      p.subtitle {
        font-size: 30px;
        font-weight: 600;
        color: #E2E8F0;
        margin-bottom: 40px;
      }
      .cta-box {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        background: rgba(255, 255, 255, 0.12);
        border: 2px solid rgba(167, 243, 208, 0.5);
        padding: 24px 56px;
        border-radius: 24px;
        box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
      }
      .cta-url {
        font-size: 40px;
        font-weight: 900;
        color: #FFFFFF;
        letter-spacing: 0.5px;
      }
      .cta-sub {
        font-size: 20px;
        font-weight: 600;
        color: #A7F3D0;
      }
    </style>
  </head>
  <body>
    <div class="grid-bg"></div>
    <div class="content">
      <div class="brand-icon">🍛</div>
      <h1>Start Your <span>Digital Mess</span> Today</h1>
      <p class="subtitle">Free Setup in 2 Minutes • No Credit Card Required</p>
      <div class="cta-box">
        <div class="cta-url">messkhata.vercel.app</div>
        <div class="cta-sub">Exact Plate Counts • Zero Wastage • Automatic Dues</div>
      </div>
    </div>
  </body>
  </html>
  `;

  await page.setContent(outroHtml);
  await page.screenshot({ path: path.join(outputDir, "outro_card.png") });
  console.log("Generated outro_card.png");

  await browser.close();
}

generateCards().catch(console.error);
