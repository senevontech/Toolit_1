import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { extname } from 'path';
import { contentMatchesExtension } from '../common/file-signature';
import {
  JobFailedError,
  JobQueueFullError,
  JobSpawnError,
  JobTimeoutError,
  runJob,
  tempOutputPath,
} from '../common/job-runner';

type PythonMode =
  | 'docx'
  | 'xlsx'
  | 'pptx'
  | 'protect'
  | 'unlock'
  | 'excel_pdf'
  | 'ppt_pdf'
  | 'word_pdf'
  | 'word_html';

const VIDEO_EXTS = ['.mp4', '.mov', '.m4v', '.webm', '.mkv', '.avi'];
const AUDIO_EXTS = ['.mp3', '.wav', '.ogg', '.opus', '.flac', '.m4a', '.aac'];

const AUDIO_FORMATS: Record<string, { ext: string; args: string[] }> = {
  mp3: { ext: 'mp3', args: ['-vn', '-acodec', 'libmp3lame', '-b:a', '192k'] },
  wav: { ext: 'wav', args: ['-vn', '-acodec', 'pcm_s16le'] },
  m4a: { ext: 'm4a', args: ['-vn', '-acodec', 'aac', '-b:a', '192k'] },
  ogg: { ext: 'ogg', args: ['-vn', '-acodec', 'libvorbis', '-q:a', '5'] },
  flac: { ext: 'flac', args: ['-vn', '-acodec', 'flac'] },
};

export function audioOutputExt(format: string) {
  return AUDIO_FORMATS[format]?.ext ?? 'mp3';
}

const DOCUMENT_TIMEOUT_MS = Number(process.env.DOCUMENT_TIMEOUT_MS) || 120_000;
const VIDEO_TIMEOUT_MS = Number(process.env.VIDEO_TIMEOUT_MS) || 300_000;

function resolveScriptPath(): string {
  const candidates = [
    path.join(__dirname, '..', 'scripts', 'convert_pdf.py'),
    path.join(__dirname, '..', '..', 'src', 'scripts', 'convert_pdf.py'),
    path.join(process.cwd(), 'src', 'scripts', 'convert_pdf.py'),
    path.join(process.cwd(), 'dist', 'scripts', 'convert_pdf.py'),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) ?? candidates[0];
}

const SCRIPT_PATH = resolveScriptPath();
const PYTHON_BIN = process.env.PYTHON_BIN || (process.platform === 'win32' ? 'python' : 'python3');
const FFMPEG_BIN = process.env.FFMPEG_BIN || 'ffmpeg';
const GHOSTSCRIPT_BIN = process.env.GHOSTSCRIPT_BIN || (process.platform === 'win32' ? 'gswin64c' : 'gs');

export function removeFile(filePath: string | undefined): void {
  if (!filePath) return;
  fs.promises.unlink(filePath).catch(() => undefined);
}

@Injectable()
export class ConverterService {
  private readonly logger = new Logger(ConverterService.name);

  pdfToWord(input: string) {
    return this.python('docx', input, ['.pdf'], 'Please upload a PDF file.');
  }

  pdfToExcel(input: string) {
    return this.python('xlsx', input, ['.pdf'], 'Please upload a PDF file.');
  }

  pdfToPpt(input: string) {
    return this.python('pptx', input, ['.pdf'], 'Please upload a PDF file.');
  }

  excelToPdf(input: string) {
    return this.python('excel_pdf', input, ['.xls', '.xlsx'], 'Please upload an Excel file (.xls or .xlsx).');
  }

  pptToPdf(input: string) {
    return this.python('ppt_pdf', input, ['.ppt', '.pptx'], 'Please upload a PowerPoint file (.ppt or .pptx).');
  }

  wordToPdf(input: string) {
    return this.python('word_pdf', input, ['.doc', '.docx'], 'Please upload a Word file (.doc or .docx).');
  }

  wordToHtml(input: string) {
    return this.python('word_html', input, ['.doc', '.docx'], 'Please upload a Word file (.doc or .docx).');
  }

  pdfProtect(input: string, password: string) {
    if (!password) this.reject(input, 'Password is required.');
    if (password.length > 128) this.reject(input, 'Password is too long.');
    return this.python('protect', input, ['.pdf'], 'Please upload a PDF file.', password);
  }

  async pdfUnlock(input: string, password: string) {
    if (!password) this.reject(input, 'Password is required.');
    try {
      return await this.python('unlock', input, ['.pdf'], 'Please upload a PDF file.', password);
    } catch (error) {
      if (error instanceof InternalServerErrorException) {
        throw new BadRequestException('Could not unlock the PDF. Check that the password is correct.');
      }
      throw error;
    }
  }

  async pdfCompress(input: string, level: string): Promise<string> {
    this.validate(input, ['.pdf'], 'Please upload a PDF file.');
    const presets: Record<string, string> = {
      low: '/printer', // light compression, high quality
      recommended: '/ebook',
      extreme: '/screen',
    };
    const output = tempOutputPath('pdf');
    return this.execute(input, output, GHOSTSCRIPT_BIN, [
      '-sDEVICE=pdfwrite',
      '-dCompatibilityLevel=1.5',
      `-dPDFSETTINGS=${presets[level] ?? presets.recommended}`,
      '-dNOPAUSE',
      '-dQUIET',
      '-dBATCH',
      '-dSAFER',
      `-sOutputFile=${output}`,
      input,
    ], DOCUMENT_TIMEOUT_MS, 'PDF compression');
  }

  videoToMp3(input: string, bitrate = '192k') {
    this.validate(input, VIDEO_EXTS, 'Please upload a video file.');
    const safeBitrate = ['128k', '192k', '256k', '320k'].includes(bitrate) ? bitrate : '192k';
    return this.ffmpeg(input, 'mp3', ['-vn', '-acodec', 'libmp3lame', '-b:a', safeBitrate]);
  }

  compressVideo(input: string, preset = 'balanced', resolution = 'original') {
    this.validate(input, VIDEO_EXTS, 'Please upload a video file.');
    const crfByPreset: Record<string, string> = { balanced: '25', smaller: '30', maximum: '34' };
    const scaleByResolution: Record<string, string> = {
      '1080p': 'scale=-2:1080',
      '720p': 'scale=-2:720',
      '480p': 'scale=-2:480',
    };
    const args = [
      '-vcodec', 'libx264',
      '-preset', 'medium',
      '-crf', crfByPreset[preset] ?? crfByPreset.balanced,
      '-acodec', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
    ];
    const scale = scaleByResolution[resolution];
    if (scale) args.unshift('-vf', scale);
    return this.ffmpeg(input, 'mp4', args);
  }

  cutVideo(input: string, startTime: string, endTime: string) {
    this.validate(input, VIDEO_EXTS, 'Please upload a video file.');
    if (!this.isValidTime(startTime) || !this.isValidTime(endTime)) {
      this.reject(input, 'Start and end time are required (seconds or hh:mm:ss).');
    }
    return this.ffmpeg(input, 'mp4', [
      '-ss', startTime,
      '-to', endTime,
      '-vcodec', 'libx264',
      '-acodec', 'aac',
      '-movflags', '+faststart',
    ]);
  }

  videoToGif(input: string, startTime = '0', duration = '5', width = '480', fps = '12') {
    this.validate(input, VIDEO_EXTS, 'Please upload a video file.');
    const start = this.isValidTime(startTime) ? startTime : '0';
    const dur = Math.min(30, Math.max(0.5, Number(duration) || 5));
    const w = [240, 320, 480, 640, 800].includes(Number(width)) ? Number(width) : 480;
    const f = Math.min(24, Math.max(5, Number(fps) || 12));
    // palettegen + paletteuse in one graph gives far better colours than the default GIF palette
    return this.ffmpeg(
      input,
      'gif',
      ['-vf', `fps=${f},scale=${w}:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5`, '-loop', '0'],
      ['-ss', start, '-t', String(dur)],
    );
  }

  muteVideo(input: string) {
    this.validate(input, VIDEO_EXTS, 'Please upload a video file.');
    const ext = extname(input).toLowerCase().slice(1);
    const outExt = ['mkv', 'webm', 'avi', 'mov'].includes(ext) ? ext : 'mp4';
    // stream copy: no re-encode, so it is fast and lossless
    return this.ffmpeg(input, outExt, ['-c:v', 'copy', '-an']);
  }

  convertAudio(input: string, format: string) {
    this.validate(input, [...AUDIO_EXTS, ...VIDEO_EXTS], 'Please upload an audio or video file.');
    const target = AUDIO_FORMATS[format] ?? AUDIO_FORMATS.mp3;
    return this.ffmpeg(input, target.ext, target.args);
  }

  cutAudio(input: string, startTime: string, endTime: string, format: string) {
    this.validate(input, AUDIO_EXTS, 'Please upload an audio file.');
    if (!this.isValidTime(startTime) || !this.isValidTime(endTime)) {
      this.reject(input, 'Start and end time are required (seconds or hh:mm:ss).');
    }
    const target = AUDIO_FORMATS[format] ?? AUDIO_FORMATS.mp3;
    return this.ffmpeg(input, target.ext, ['-ss', startTime, '-to', endTime, ...target.args]);
  }

  // ---------------------------------------------------------------- helpers

  private python(mode: PythonMode, input: string, exts: string[], message: string, password?: string) {
    this.validate(input, exts, message);
    const outputExt = mode === 'protect' || mode === 'unlock' || mode.endsWith('_pdf')
      ? 'pdf'
      : mode === 'word_html' ? 'html' : mode;
    const output = tempOutputPath(outputExt);
    const args = [SCRIPT_PATH, mode, input, output];
    if (password !== undefined) args.push('--password-stdin');
    return this.execute(input, output, PYTHON_BIN, args, DOCUMENT_TIMEOUT_MS, `Conversion (${mode})`, password);
  }

  /** `inputArgs` go before -i (e.g. fast seeking with -ss / -t). */
  private ffmpeg(input: string, outputExt: string, args: string[], inputArgs: string[] = []) {
    const output = tempOutputPath(outputExt);
    return this.execute(
      input,
      output,
      FFMPEG_BIN,
      ['-y', '-hide_banner', '-loglevel', 'error', ...inputArgs, '-i', input, ...args, output],
      VIDEO_TIMEOUT_MS,
      'Video processing',
    );
  }

  /** Runs the job, always deletes the upload, and returns the output path on success. */
  private async execute(
    input: string,
    output: string,
    command: string,
    args: string[],
    timeoutMs: number,
    label: string,
    stdin?: string,
  ): Promise<string> {
    try {
      await runJob(command, args, { timeoutMs, stdin });
      if (!fs.existsSync(output)) {
        throw new InternalServerErrorException(`${label} did not produce an output file.`);
      }
      return output;
    } catch (error) {
      removeFile(output);
      throw this.toHttpError(error, label);
    } finally {
      removeFile(input);
    }
  }

  private toHttpError(error: unknown, label: string): HttpException {
    if (error instanceof HttpException) return error;
    if (error instanceof JobQueueFullError) {
      return new ServiceUnavailableException(error.message);
    }
    if (error instanceof JobTimeoutError) {
      this.logger.warn(error.message);
      return new ServiceUnavailableException(`${label} took too long. Try a smaller file.`);
    }
    if (error instanceof JobSpawnError) {
      this.logger.error(error.message);
      return new ServiceUnavailableException(`${label} is temporarily unavailable.`);
    }
    if (error instanceof JobFailedError) {
      // Full stderr stays in the server log only — it can contain paths and internals.
      this.logger.error(`${error.message}\n${error.stderr}`);
      return new InternalServerErrorException(`${label} failed. The file may be damaged or unsupported.`);
    }
    this.logger.error(String(error));
    return new InternalServerErrorException(`${label} failed.`);
  }

  private validate(input: string, exts: string[], message: string): void {
    const ext = extname(input).toLowerCase();
    if (!exts.includes(ext)) this.reject(input, message);
    if (!contentMatchesExtension(input, ext)) {
      this.reject(input, `The file content does not look like a valid ${ext} file.`);
    }
  }

  private reject(input: string, message: string): never {
    removeFile(input);
    throw new BadRequestException(message);
  }

  private isValidTime(value: string): boolean {
    return /^\d+(\.\d+)?$/.test(value ?? '') || /^\d{1,2}:\d{2}(:\d{2})?(\.\d+)?$/.test(value ?? '');
  }
}
