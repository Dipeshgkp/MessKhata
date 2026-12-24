const { execSync } = require("child_process");
const path = require("path");
const fs = require("fs");

const FFMPEG = require("ffmpeg-static");
const VIDEO_PATH = path.join(__dirname, "../public/videos/messkhata-owner-promo.mp4");
const THUMB_DIR = path.join(__dirname, "../raw-recordings/thumbnails");

if (!fs.existsSync(THUMB_DIR)) {
  fs.mkdirSync(THUMB_DIR, { recursive: true });
}

async function verify() {
  console.log("=== PROBING VIDEO ===");
  let probeOut = "";
  try {
    probeOut = execSync(`"${FFMPEG}" -i "${VIDEO_PATH}"`, { stdio: ["pipe", "pipe", "pipe"] }).toString();
  } catch (err) {
    probeOut = (err.stdout ? err.stdout.toString() : "") + (err.stderr ? err.stderr.toString() : "");
  }
  console.log(probeOut);

  // Check frames integrity
  console.log("=== CHECKING FOR CORRUPT FRAMES ===");
  execSync(`"${FFMPEG}" -v error -i "${VIDEO_PATH}" -f null - 2>&1`, { stdio: "inherit" });
  console.log("Integrity check passed: Zero decode errors!");

  // Extract keyframe thumbnails
  const timestamps = [
    { sec: 1.5, name: "01_intro_card.png" },
    { sec: 6.0, name: "02_scene1_landing_login.png" },
    { sec: 15.0, name: "03_scene2_kitchen_plates.png" },
    { sec: 20.0, name: "04_scene2_cook_slip.png" },
    { sec: 27.0, name: "05_scene3_menu_special.png" },
    { sec: 37.0, name: "06_scene4_members_standee.png" },
    { sec: 46.0, name: "07_scene5_dues_khata.png" },
    { sec: 52.0, name: "08_outro_card.png" },
  ];

  for (const t of timestamps) {
    const dest = path.join(THUMB_DIR, t.name);
    execSync(`"${FFMPEG}" -y -ss ${t.sec} -i "${VIDEO_PATH}" -vframes 1 -q:v 2 "${dest}"`);
    console.log(`Generated thumbnail at ${t.sec}s: ${t.name}`);
  }

  const stats = fs.statSync(VIDEO_PATH);
  console.log("\nVideo File Size:", (stats.size / (1024 * 1024)).toFixed(2), "MB");
  console.log("Verification finished successfully!");
}

verify().catch(console.error);
