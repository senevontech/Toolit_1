import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';
import * as fs from 'fs';
import { audioOrVideoUpload, audioUpload, documentUpload, videoUpload } from '../config/multer.config';
import { audioOutputExt, ConverterService, removeFile } from './converter.service';

const MIME: Record<string, string> = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  pdf: 'application/pdf',
  html: 'text/html; charset=utf-8',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  gif: 'image/gif',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  flac: 'audio/flac',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
  avi: 'video/x-msvideo',
  mov: 'video/quicktime',
};

/** Heavy conversions: 10 per minute per IP (global default is more generous). */
const HEAVY = { default: { limit: 10, ttl: 60_000 } };

function requireFile(file?: Express.Multer.File): Express.Multer.File {
  if (!file) throw new BadRequestException('File not uploaded');
  return file;
}

/** Streams the output file to the client and deletes it afterwards. */
function sendAndCleanup(res: Response, filePath: string, contentType: string, downloadName: string) {
  const stat = fs.statSync(filePath);
  res.set({
    'Content-Type': contentType,
    'Content-Length': String(stat.size),
    'Content-Disposition': `attachment; filename="${downloadName}"`,
    'Cache-Control': 'no-store',
  });
  const stream = fs.createReadStream(filePath);
  const cleanup = () => removeFile(filePath);
  stream.on('error', () => {
    cleanup();
    if (!res.headersSent) res.status(500).end();
    else res.destroy();
  });
  res.on('close', cleanup);
  stream.pipe(res);
}

@Controller('converter')
@Throttle(HEAVY)
export class ConverterController {
  constructor(private readonly converter: ConverterService) {}

  @Post('pdf-word')
  @UseInterceptors(FileInterceptor('file', documentUpload))
  async pdfToWord(@UploadedFile() file: Express.Multer.File, @Res() res: Response) {
    const out = await this.converter.pdfToWord(requireFile(file).path);
    sendAndCleanup(res, out, MIME.docx, 'converted.docx');
  }

  @Post('pdf-excel')
  @UseInterceptors(FileInterceptor('file', documentUpload))
  async pdfToExcel(@UploadedFile() file: Express.Multer.File, @Res() res: Response) {
    const out = await this.converter.pdfToExcel(requireFile(file).path);
    sendAndCleanup(res, out, MIME.xlsx, 'converted.xlsx');
  }

  @Post('excel-pdf')
  @UseInterceptors(FileInterceptor('file', documentUpload))
  async excelToPdf(@UploadedFile() file: Express.Multer.File, @Res() res: Response) {
    const out = await this.converter.excelToPdf(requireFile(file).path);
    sendAndCleanup(res, out, MIME.pdf, 'converted.pdf');
  }

  @Post('pdf-ppt')
  @UseInterceptors(FileInterceptor('file', documentUpload))
  async pdfToPpt(@UploadedFile() file: Express.Multer.File, @Res() res: Response) {
    const out = await this.converter.pdfToPpt(requireFile(file).path);
    sendAndCleanup(res, out, MIME.pptx, 'converted.pptx');
  }

  @Post('ppt-pdf')
  @UseInterceptors(FileInterceptor('file', documentUpload))
  async pptToPdf(@UploadedFile() file: Express.Multer.File, @Res() res: Response) {
    const out = await this.converter.pptToPdf(requireFile(file).path);
    sendAndCleanup(res, out, MIME.pdf, 'converted.pdf');
  }

  @Post('word-pdf')
  @UseInterceptors(FileInterceptor('file', documentUpload))
  async wordToPdf(@UploadedFile() file: Express.Multer.File, @Res() res: Response) {
    const out = await this.converter.wordToPdf(requireFile(file).path);
    sendAndCleanup(res, out, MIME.pdf, 'converted.pdf');
  }

  @Post('word-html')
  @UseInterceptors(FileInterceptor('file', documentUpload))
  async wordToHtml(@UploadedFile() file: Express.Multer.File, @Res() res: Response) {
    const out = await this.converter.wordToHtml(requireFile(file).path);
    sendAndCleanup(res, out, MIME.html, 'converted.html');
  }

  @Post('pdf-protect')
  @UseInterceptors(FileInterceptor('file', documentUpload))
  async pdfProtect(
    @UploadedFile() file: Express.Multer.File,
    @Body('password') password: string,
    @Res() res: Response,
  ) {
    const out = await this.converter.pdfProtect(requireFile(file).path, password);
    sendAndCleanup(res, out, MIME.pdf, 'protected.pdf');
  }

  @Post('pdf-unlock')
  @UseInterceptors(FileInterceptor('file', documentUpload))
  async pdfUnlock(
    @UploadedFile() file: Express.Multer.File,
    @Body('password') password: string,
    @Res() res: Response,
  ) {
    const out = await this.converter.pdfUnlock(requireFile(file).path, password);
    sendAndCleanup(res, out, MIME.pdf, 'unlocked.pdf');
  }

  @Post('pdf-compress')
  @UseInterceptors(FileInterceptor('file', documentUpload))
  async pdfCompress(
    @UploadedFile() file: Express.Multer.File,
    @Body('level') level: string,
    @Res() res: Response,
  ) {
    const out = await this.converter.pdfCompress(requireFile(file).path, level);
    sendAndCleanup(res, out, MIME.pdf, 'compressed.pdf');
  }

  @Post('video-mp3')
  @UseInterceptors(FileInterceptor('file', videoUpload))
  async videoToMp3(
    @UploadedFile() file: Express.Multer.File,
    @Body('bitrate') bitrate: string,
    @Res() res: Response,
  ) {
    const out = await this.converter.videoToMp3(requireFile(file).path, bitrate);
    sendAndCleanup(res, out, MIME.mp3, 'converted.mp3');
  }

  @Post('video-compress')
  @UseInterceptors(FileInterceptor('file', videoUpload))
  async videoCompress(
    @UploadedFile() file: Express.Multer.File,
    @Body('preset') preset: string,
    @Body('resolution') resolution: string,
    @Res() res: Response,
  ) {
    const out = await this.converter.compressVideo(requireFile(file).path, preset, resolution);
    sendAndCleanup(res, out, MIME.mp4, 'compressed.mp4');
  }

  @Post('video-cut')
  @UseInterceptors(FileInterceptor('file', videoUpload))
  async videoCut(
    @UploadedFile() file: Express.Multer.File,
    @Body('startTime') startTime: string,
    @Body('endTime') endTime: string,
    @Res() res: Response,
  ) {
    const out = await this.converter.cutVideo(requireFile(file).path, startTime, endTime);
    sendAndCleanup(res, out, MIME.mp4, 'clip.mp4');
  }

  @Post('video-gif')
  @UseInterceptors(FileInterceptor('file', videoUpload))
  async videoGif(
    @UploadedFile() file: Express.Multer.File,
    @Body('startTime') startTime: string,
    @Body('duration') duration: string,
    @Body('width') width: string,
    @Body('fps') fps: string,
    @Res() res: Response,
  ) {
    const out = await this.converter.videoToGif(requireFile(file).path, startTime, duration, width, fps);
    sendAndCleanup(res, out, MIME.gif, 'animation.gif');
  }

  @Post('video-mute')
  @UseInterceptors(FileInterceptor('file', videoUpload))
  async videoMute(@UploadedFile() file: Express.Multer.File, @Res() res: Response) {
    const out = await this.converter.muteVideo(requireFile(file).path);
    const ext = out.slice(out.lastIndexOf('.') + 1);
    sendAndCleanup(res, out, MIME[ext] ?? MIME.mp4, `muted.${ext}`);
  }

  @Post('audio-convert')
  @UseInterceptors(FileInterceptor('file', audioOrVideoUpload))
  async audioConvert(
    @UploadedFile() file: Express.Multer.File,
    @Body('format') format: string,
    @Res() res: Response,
  ) {
    const out = await this.converter.convertAudio(requireFile(file).path, format);
    const ext = audioOutputExt(format);
    sendAndCleanup(res, out, MIME[ext], `converted.${ext}`);
  }

  @Post('audio-cut')
  @UseInterceptors(FileInterceptor('file', audioUpload))
  async audioCut(
    @UploadedFile() file: Express.Multer.File,
    @Body('startTime') startTime: string,
    @Body('endTime') endTime: string,
    @Body('format') format: string,
    @Res() res: Response,
  ) {
    const out = await this.converter.cutAudio(requireFile(file).path, startTime, endTime, format);
    const ext = audioOutputExt(format);
    sendAndCleanup(res, out, MIME[ext], `clip.${ext}`);
  }
}
