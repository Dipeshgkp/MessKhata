const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const OUTPUT_DIR = path.join(__dirname, "../raw-recordings");

const captions = [
  {
    num: "1",
    file: "overlay_scene1.png",
    text: "Built for Indian Messes — English, Hindi & Marathi",
  },
  {
    num: "2",
    file: "overlay_scene2.png",
    text: "Live Kitchen Count & 1-Tap Cook Slip Before Cutoff",
  },
  {
    num: "3",
    file: "overlay_scene3.png",
    text: "Separate Paneer & Chicken Special Pricing",
  },
  {
    num: "4",
    file: "overlay_scene4.png",
    text: "Instant Student Onboarding via QR Code",
  },
  {
    num: "5",
    file: "overlay_scene5.png",
    text: "Automatic Monthly Billing & WhatsApp Reminders",
  },
];

async function generateOverlays() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  for (const c of captions) {
    const html = `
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
        .lower-third {
          position: absolute;
          bottom: 50px;
          left: 50%;
          transform: translateX(-50%);
          display: inline-flex;
          align-items: center;
          gap: 16px;
          background: rgba(15, 81, 50, 0.94);
          border: 1.5px solid rgba(167, 243, 208, 0.5);
          padding: 14px 36px;
          border-radius: 9999px;
          box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45);
          backdrop-filter: blur(12px);
        }
        .step-num {
          background: #A7F3D0;
          color: #0F5132;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 17px;
          font-weight: 900;
        }
        .caption-text {
          color: #FFFFFF;
          font-size: 23px;
          font-weight: 700;
          letter-spacing: -0.3px;
        }
      </style>
    </head>
    <body>
      <div class="lower-third">
        <div class="step-num">${c.num}</div>
        <div class="caption-text">${c.text}</div>
      </div>
    </body>
    </html>
    `;

    await page.setContent(html);
    const dest = path.join(OUTPUT_DIR, c.file);
    await page.screenshot({ path: dest, omitBackground: true });
    console.log("Saved overlay:", c.file);
  }

  await browser.close();
}

generateOverlays().catch(console.error);
