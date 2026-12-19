import { fetchFile, getFfmpeg } from "./ffmpegClient";

export type ExportClip = {
  kind: "video" | "image";
  file: File;
  trimStart: number;
  durationSeconds: number;
  caption: string;
};

export type ExportBgm = {
  file: File;
  volume: number;
} | null;

export type ExportOptions = {
  clips: ExportClip[];
  bgm: ExportBgm;
  onStage?: (stage: string) => void;
};

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const SCALE_PAD_FILTER = `scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=decrease,pad=${WIDTH}:${HEIGHT}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1`;

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let current = "";
  for (const char of text) {
    const candidate = current + char;
    if (current && ctx.measureText(candidate).width > maxWidth) {
      lines.push(current);
      current = char;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function renderCaptionPng(text: string): Promise<Uint8Array> {
  const canvasWidth = 1000;
  const fontSize = 52;
  const lineHeight = Math.round(fontSize * 1.45);
  const verticalPadding = 36;
  const font = `bold ${fontSize}px "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif`;

  const measureCanvas = document.createElement("canvas");
  const measureCtx = measureCanvas.getContext("2d");
  if (!measureCtx) throw new Error("Canvas 2D context is not available");
  measureCtx.font = font;
  const lines = wrapText(measureCtx, text, canvasWidth - 80);

  const canvas = document.createElement("canvas");
  canvas.width = canvasWidth;
  canvas.height = lines.length * lineHeight + verticalPadding * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context is not available");

  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  if (typeof ctx.roundRect === "function") {
    ctx.beginPath();
    ctx.roundRect(0, 0, canvas.width, canvas.height, 24);
    ctx.fill();
  } else {
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.font = font;
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, index) => {
    const y = verticalPadding + lineHeight * index + lineHeight / 2;
    ctx.fillText(line, canvas.width / 2, y);
  });

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("テロップ画像の生成に失敗しました。");
  return new Uint8Array(await blob.arrayBuffer());
}

export async function exportVideo(options: ExportOptions): Promise<Blob> {
  const ffmpeg = await getFfmpeg();
  const segmentNames: string[] = [];

  for (let i = 0; i < options.clips.length; i++) {
    const clip = options.clips[i];
    options.onStage?.(`クリップ ${i + 1}/${options.clips.length} を処理中...`);

    const inputName = `clip_input_${i}`;
    await ffmpeg.writeFile(inputName, await fetchFile(clip.file));

    let captionName: string | null = null;
    if (clip.caption.trim()) {
      captionName = `caption_${i}.png`;
      await ffmpeg.writeFile(captionName, await renderCaptionPng(clip.caption.trim()));
    }

    const segmentName = `segment_${i}.mp4`;
    const args: string[] = [];

    if (clip.kind === "image") {
      args.push("-loop", "1", "-t", String(clip.durationSeconds), "-i", inputName);
    } else {
      args.push("-ss", String(clip.trimStart), "-t", String(clip.durationSeconds), "-i", inputName);
    }

    if (captionName) {
      args.push("-i", captionName);
      args.push(
        "-filter_complex",
        `[0:v]${SCALE_PAD_FILTER}[base];[base][1:v]overlay=x=(W-w)/2:y=H-h-80[vout]`,
      );
    } else {
      args.push("-filter_complex", `[0:v]${SCALE_PAD_FILTER}[vout]`);
    }

    args.push(
      "-map",
      "[vout]",
      "-r",
      String(FPS),
      "-pix_fmt",
      "yuv420p",
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-an",
      segmentName,
    );

    await ffmpeg.exec(args);
    segmentNames.push(segmentName);
  }

  options.onStage?.("クリップを結合しています...");
  const concatList = segmentNames.map((name) => `file '${name}'`).join("\n");
  await ffmpeg.writeFile("concat_list.txt", concatList);
  await ffmpeg.exec(["-f", "concat", "-safe", "0", "-i", "concat_list.txt", "-c", "copy", "concat_output.mp4"]);

  let finalOutputName = "concat_output.mp4";

  if (options.bgm) {
    options.onStage?.("BGMを合成しています...");
    await ffmpeg.writeFile("bgm_input", await fetchFile(options.bgm.file));
    await ffmpeg.exec([
      "-i",
      "concat_output.mp4",
      "-stream_loop",
      "-1",
      "-i",
      "bgm_input",
      "-filter_complex",
      `[1:a]volume=${options.bgm.volume}[aout]`,
      "-map",
      "0:v",
      "-map",
      "[aout]",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-shortest",
      "final_output.mp4",
    ]);
    finalOutputName = "final_output.mp4";
  }

  options.onStage?.("書き出し中...");
  const data = await ffmpeg.readFile(finalOutputName);
  const bytes = data as Uint8Array;
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return new Blob([buffer], { type: "video/mp4" });
}
