import { exec } from 'child_process';
import path from 'path';
import fs from 'fs';
import os from 'os';

export interface RenderClip {
  filePath: string;
  trimStart: number;
  trimEnd: number;
  title: string;
}

export interface RenderOptions {
  outputPath: string;
  clips: RenderClip[];
  transitionClipPath?: string;
  useTransition: boolean;
  mainTitle: string;
  rankingLines: {
    position: number;
    label: string;
    color: string;
  }[];
}

const FFMPEG_PATH =
  process.env.FFMPEG_PATH ||
  path.join(
    process.resourcesPath || '',
    'ffmpeg',
    process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg'
  );

function getFfmpeg(): string {
  // 1. Env override
  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) {
    return process.env.FFMPEG_PATH;
  }
  // 2. Bundled with app
  if (fs.existsSync(FFMPEG_PATH)) return FFMPEG_PATH;
  // 3. Linux/WSL: let shell find it
  if (process.platform === 'linux') return 'ffmpeg';
  // 4. Windows: try explicit path
  if (process.platform === 'win32') {
    const winPath = 'C:\\Users\\Garay\\OneDrive\\Documents\\ffmpeg-2026-05-11-git-17bc88e67f-essentials_build\\bin\\ffmpeg.exe';
    if (fs.existsSync(winPath)) return winPath;
  }
  return 'ffmpeg';
}

function getFontPath(): string | null {
  const platform = process.platform;
  const candidates: string[] = [];
  if (platform === 'linux') {
    candidates.push(
      '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
      '/usr/share/fonts/TTF/DejaVuSans.ttf',
      '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
    );
  } else if (platform === 'darwin') {
    candidates.push(
      '/System/Library/Fonts/Helvetica.ttc',
      '/System/Library/Fonts/SFNSText.ttf',
      '/Library/Fonts/Arial.ttf',
    );
  } else if (platform === 'win32') {
    candidates.push(
      'C:\\Windows\\Fonts\\arial.ttf',
      'C:\\Windows\\Fonts\\Arial.ttf',
      'C:\\Windows\\Fonts\\calibri.ttf',
    );
  }
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function escapeText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "'\\\\\\''")
    .replace(/%/g, '\\%')
    .replace(/{/g, '\\{')
    .replace(/}/g, '\\}')
    .replace(/\n/g, ' ');
}

function buildDrawText(text: string, x: string, y: string, fontSize: number, fontColor: string): string {
  if (!text) return '';
  const fontPath = getFontPath();
  const escaped = escapeText(text);
  const fontPart = fontPath ? `fontfile='${fontPath.replace(/:/g, '\\:').replace(/\\/g, '\\\\')}':` : '';
  const colorHex = fontColor.replace('#', '');
  return (
    `drawtext=text='${escaped}':` +
    `${fontPart}` +
    `x=${x}:y=${y}:` +
    `fontsize=${fontSize}:` +
    `fontcolor=${colorHex}:` +
    `shadowcolor=black@0.6:shadowx=2:shadowy=2`
  );
}

export async function renderVideo(
  options: RenderOptions,
  onProgress: (percent: number, message: string) => void
): Promise<void> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rankvideo-'));
  const ffmpeg = getFfmpeg();

  try {
    const processedClips: string[] = [];

    for (let i = 0; i < options.clips.length; i++) {
      const clip = options.clips[i];
      const outputFile = path.join(tmpDir, `clip_${i}.ts`);
      const filters: string[] = [];

      if (options.mainTitle) {
        filters.push(buildDrawText(options.mainTitle, '(w-text_w)/2', '40', 36, 'white'));
      }

      const lineHeight = 32;
      const startY = 100;
      options.rankingLines.forEach((line, idx) => {
        const text = `TOP ${line.position}: ${line.label}`;
        filters.push(buildDrawText(text, '20', String(startY + idx * lineHeight), 22, line.color));
      });

      if (clip.title) {
        filters.push(buildDrawText(clip.title, '(w-text_w)/2', 'h-80', 28, 'FFD700'));
      }

      const filterChain = filters.filter(Boolean).join(',');

      const ffArgs: string[] = [
        '-ss', String(clip.trimStart),
        '-to', String(clip.trimEnd),
        '-i', clip.filePath,
      ];

      if (filterChain) {
        ffArgs.push('-vf', filterChain);
      }

      ffArgs.push(
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '23',
        '-c:a', 'aac',
        '-b:a', '128k',
        '-f', 'mpegts',
        '-y', outputFile,
      );

      await execFfmpeg(ffmpeg, ffArgs);
      onProgress(Math.round(((i + 1) / options.clips.length) * 60), `Clip ${i + 1}/${options.clips.length}`);

      processedClips.push(outputFile);

      if (options.useTransition && options.transitionClipPath && i < options.clips.length - 1) {
        const transFile = path.join(tmpDir, `trans_${i}.ts`);
        await execFfmpeg(ffmpeg, [
          '-i', options.transitionClipPath,
          '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '23',
          '-c:a', 'aac', '-b:a', '128k',
          '-f', 'mpegts', '-y', transFile,
        ]);
        processedClips.push(transFile);
      }
    }

    onProgress(80, 'Concatenando...');

    const concatList = processedClips.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n');
    const concatFile = path.join(tmpDir, 'concat.txt');
    fs.writeFileSync(concatFile, concatList);

    await execFfmpeg(ffmpeg, [
      '-f', 'concat', '-safe', '0', '-i', concatFile,
      '-c', 'copy', '-y', options.outputPath,
    ]);

    onProgress(100, 'Completado');
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ok */ }
  }
}

function execFfmpeg(ffmpegPath: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const cmd = [ffmpegPath, ...args.map((a) => `"${a.replace(/"/g, '\\"')}"`)].join(' ');
    const proc = exec(cmd, { maxBuffer: 10 * 1024 * 1024 });
    let stderr = '';
    proc.stderr?.on('data', (d: string) => { stderr += d; });
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg error: ${stderr.slice(-300)}`));
    });
    proc.on('error', () => reject(new Error('FFmpeg no encontrado. Ejecuta: sudo apt install ffmpeg')));
  });
}
