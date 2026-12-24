const { execSync } = require("child_process");
const path = require("path");
const fs = require("fs");

const FFMPEG = require("ffmpeg-static");
const RAW_DIR = path.join(__dirname, "../../raw-recordings");
const OUTPUT_FILE = path.join(__dirname, "../../public/videos/messkhata-student-promo.mp4");

function runCmd(cmd) {
  console.log("[FFmpeg Cmd]:", cmd);
  execSync(cmd, { stdio: "inherit" });
}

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

async function assemble() {
  console.log("=== STEP 1: Process Intro & Outro Cards ===");
  const introImg = path.join(RAW_DIR, "student_intro_card.png");
  const outroImg = path.join(RAW_DIR, "student_outro_card.png");
  const studioBg = path.join(RAW_DIR, "student_studio_bg.png");

  const procIntro = path.join(RAW_DIR, "proc_student_intro.mp4");
  const procOutro = path.join(RAW_DIR, "proc_student_outro.mp4");

  // 1. Intro Card (3.0s, fade in 0.4s)
  runCmd(
    `"${FFMPEG}" -y -loop 1 -t 3.0 -i "${introImg}" -vf "format=yuv420p,scale=1920:1080,fade=t=in:st=0:d=0.4" -r 30 -c:v libx264 -pix_fmt yuv420p "${procIntro}"`
  );

  // 2. Outro Card (4.0s, fade out 0.5s at end)
  runCmd(
    `"${FFMPEG}" -y -loop 1 -t 4.0 -i "${outroImg}" -vf "format=yuv420p,scale=1920:1080,fade=t=out:st=3.5:d=0.5" -r 30 -c:v libx264 -pix_fmt yuv420p "${procOutro}"`
  );

  console.log("=== STEP 2: Process Scenes Framed in Studio Canvas ===");
  const scenes = [
    {
      raw: path.join(RAW_DIR, "student_scene1.webm"),
      overlay: path.join(RAW_DIR, "student_overlay_1.png"),
      proc: path.join(RAW_DIR, "proc_student_scene1.mp4"),
      targetDur: 7.0,
    },
    {
      raw: path.join(RAW_DIR, "student_scene2.webm"),
      overlay: path.join(RAW_DIR, "student_overlay_2.png"),
      proc: path.join(RAW_DIR, "proc_student_scene2.mp4"),
      targetDur: 10.0,
    },
    {
      raw: path.join(RAW_DIR, "student_scene3.webm"),
      overlay: path.join(RAW_DIR, "student_overlay_3.png"),
      proc: path.join(RAW_DIR, "proc_student_scene3.mp4"),
      targetDur: 10.0,
    },
    {
      raw: path.join(RAW_DIR, "student_scene4.webm"),
      overlay: path.join(RAW_DIR, "student_overlay_4.png"),
      proc: path.join(RAW_DIR, "proc_student_scene4.mp4"),
      targetDur: 8.0,
    },
    {
      raw: path.join(RAW_DIR, "student_scene5.webm"),
      overlay: path.join(RAW_DIR, "student_overlay_5.png"),
      proc: path.join(RAW_DIR, "proc_student_scene5.mp4"),
      targetDur: 9.0,
    },
  ];

  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    const dur = getDuration(s.raw);
    const useDur = Math.min(dur || s.targetDur, s.targetDur);
    console.log(`Processing Student Scene ${i + 1}: Raw Duration = ${dur.toFixed(2)}s -> Target = ${useDur.toFixed(2)}s`);

    // Scale mobile screen to 420x910, place onto 1920x1080 studio background at (750, 70), then apply overlay with bezel + flanks + pill
    const filter = `[0:v]scale=420:910:force_original_aspect_ratio=decrease,pad=420:910:(ow-iw)/2:(oh-ih)/2,format=yuv420p[screen];[1:v]scale=1920:1080,format=yuv420p[bg];[bg][screen]overlay=750:70[composited];[2:v]format=rgba,fade=t=in:st=0.2:d=0.4:alpha=1[ovr];[composited][ovr]overlay=0:0[final]`;

    runCmd(
      `"${FFMPEG}" -y -i "${s.raw}" -loop 1 -i "${studioBg}" -i "${s.overlay}" -t ${useDur} -filter_complex "${filter}" -map "[final]" -r 30 -c:v libx264 -pix_fmt yuv420p "${s.proc}"`
    );
  }

  console.log("=== STEP 3: Assemble Clips with Smooth xfade Transitions ===");
  const clipList = [
    procIntro,
    scenes[0].proc,
    scenes[1].proc,
    scenes[2].proc,
    scenes[3].proc,
    scenes[4].proc,
    procOutro,
  ];

  const durations = clipList.map((c) => getDuration(c));
  console.log("Clips and durations:", durations);

  const TRANSITION_DUR = 0.5;
  let filterComplex = "";
  let currentOffset = durations[0] - TRANSITION_DUR;
  let lastLabel = "v0";

  const inputsStr = clipList.map((c) => `-i "${c}"`).join(" ");

  for (let i = 1; i < clipList.length; i++) {
    const nextLabel = i === clipList.length - 1 ? "vout" : `v${i}`;
    const prevInput = i === 1 ? "[0:v]" : `[${lastLabel}]`;
    const nextInput = `[${i}:v]`;
    const transType = i % 2 === 0 ? "slideleft" : "fade";

    filterComplex += `${prevInput}${nextInput}xfade=transition=${transType}:duration=${TRANSITION_DUR}:offset=${currentOffset.toFixed(2)}[${nextLabel}];`;
    lastLabel = nextLabel;

    if (i < clipList.length - 1) {
      currentOffset = currentOffset + durations[i] - TRANSITION_DUR;
    }
  }

  filterComplex = filterComplex.slice(0, -1);

  const outputDir = path.dirname(OUTPUT_FILE);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const finalCmd = `"${FFMPEG}" -y ${inputsStr} -filter_complex "${filterComplex}" -map "[vout]" -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -r 30 "${OUTPUT_FILE}"`;
  runCmd(finalCmd);

  const finalDuration = getDuration(OUTPUT_FILE);
  console.log(`\n🎉 STUDENT PROMO VIDEO SUCCESSFULLY CREATED!`);
  console.log(`Output: ${OUTPUT_FILE}`);
  console.log(`Final Duration: ${finalDuration.toFixed(2)}s`);
}

assemble().catch(console.error);
