const { execSync } = require("child_process");
const path = require("path");
const fs = require("fs");

const FFMPEG = require("ffmpeg-static");
const VIDEO_PATH = path.join(__dirname, "../../public/videos/messkhata-student-promo.mp4");
const THUMBS_DIR = path.join(__dirname, "../../raw-recordings/student_thumbs");
const ARTIFACT_DIR = "C:/Users/dpyad/.gemini/antigravity/brain/f7a2ad31-7960-4334-a670-528afc923e5c";

function getDuration(filePath) {
  let out = "";
  try {
    out = execSync(`"${FFMPEG}" -i "${filePath}"`, { stdio: ["pipe", "pipe", "pipe"] }).toString();
  } catch (err) {
    out = (err.stdout ? err.stdout.toString() : "") + (err.stderr ? err.stderr.toString() : "");
  }
  const match = out.match(/Duration: (\d{2}):(\d{2}):(\d{2}\.\d{2})/);
  if (!match) return 0;
  const hours = parseFloat(match[1]);
  const mins = parseFloat(match[2]);
  const secs = parseFloat(match[3]);
  return hours * 3600 + mins * 60 + secs;
}

async function verify() {
  console.log("=== VERIFYING STUDENT PROMO VIDEO ===");
  if (!fs.existsSync(VIDEO_PATH)) {
    throw new Error(`Video file not found at ${VIDEO_PATH}`);
  }

  const stat = fs.statSync(VIDEO_PATH);
  const sizeMB = (stat.size / (1024 * 1024)).toFixed(2);
  const duration = getDuration(VIDEO_PATH);

  console.log(`Video File: ${VIDEO_PATH}`);
  console.log(`File Size: ${sizeMB} MB`);
  console.log(`Duration: ${duration.toFixed(2)} seconds`);

  if (duration < 40 || duration > 50) {
    throw new Error(`Duration ${duration.toFixed(2)}s outside 40–50s requirement!`);
  }

  // Decode test
  console.log("Running integrity decode test...");
  execSync(`"${FFMPEG}" -v error -i "${VIDEO_PATH}" -f null -`, { stdio: "inherit" });
  console.log("Decode test passed with 0 errors!");

  // Extract keyframe thumbnails
  if (!fs.existsSync(THUMBS_DIR)) {
    fs.mkdirSync(THUMBS_DIR, { recursive: true });
  }

  const sampleTimestamps = [
    { time: "00:00:01.5", name: "01_intro_card.png" },
    { time: "00:00:05.5", name: "02_scene1_join_mess.png" },
    { time: "00:00:13.0", name: "03_scene2_today_skip.png" },
    { time: "00:00:23.0", name: "04_scene3_dinner_special.png" },
    { time: "00:00:32.0", name: "05_scene4_vacation_calendar.png" },
    { time: "00:00:41.0", name: "06_scene5_passbook_upi.png" },
    { time: "00:00:46.0", name: "07_outro_card.png" },
  ];

  console.log("Extracting preview thumbnails...");
  const artifactThumbsDir = path.join(ARTIFACT_DIR, "student_promo_thumbs");
  if (!fs.existsSync(artifactThumbsDir)) {
    fs.mkdirSync(artifactThumbsDir, { recursive: true });
  }

  for (const s of sampleTimestamps) {
    const localDest = path.join(THUMBS_DIR, s.name);
    const artifactDest = path.join(artifactThumbsDir, s.name);
    execSync(`"${FFMPEG}" -y -ss ${s.time} -i "${VIDEO_PATH}" -vframes 1 -q:v 2 "${localDest}"`, { stdio: "pipe" });
    fs.copyFileSync(localDest, artifactDest);
    console.log(`Extracted: ${s.name} at ${s.time}`);
  }

  // Copy final video to artifact directory
  const artifactVideoPath = path.join(ARTIFACT_DIR, "messkhata-student-promo.mp4");
  fs.copyFileSync(VIDEO_PATH, artifactVideoPath);
  console.log("Copied video to artifact directory:", artifactVideoPath);

  console.log("\nALL VERIFICATIONS PASSED!");
}

verify().catch((err) => {
  console.error(err);
  process.exit(1);
});
