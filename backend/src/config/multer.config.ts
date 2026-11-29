import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import { diskStorage, Options } from 'multer';
import { extname, resolve } from 'path';

export const UPLOAD_DIR = resolve(process.env.UPLOAD_DIR || './uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const MB = 1024 * 1024;

export const DOCUMENT_EXTENSIONS = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt'];
export const VIDEO_EXTENSIONS = ['.mp4', '.mov', '.m4v', '.webm', '.mkv', '.avi'];
export const AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.opus', '.flac', '.m4a', '.aac'];

function buildMulterOptions(maxSizeMb: number, allowedExtensions: string[]): Options {
  return {
    storage: diskStorage({
      destination: UPLOAD_DIR,
      filename: (_req, file, cb) => {
        cb(null, `${Date.now()}-${randomUUID()}${extname(file.originalname).toLowerCase()}`);
      },
    }),
    limits: {
      fileSize: maxSizeMb * MB,
      files: 1,
      fields: 10,
    },
    fileFilter: (_req, file, cb) => {
      const ext = extname(file.originalname).toLowerCase();
      if (allowedExtensions.includes(ext)) {
        cb(null, true);
      } else {
        cb(new BadRequestException(`Unsupported file type: ${ext || 'unknown'}`));
      }
    },
  };
}

export const documentUpload = buildMulterOptions(Number(process.env.MAX_DOCUMENT_MB) || 50, DOCUMENT_EXTENSIONS);
export const videoUpload = buildMulterOptions(Number(process.env.MAX_VIDEO_MB) || 100, VIDEO_EXTENSIONS);
export const audioUpload = buildMulterOptions(Number(process.env.MAX_AUDIO_MB) || 50, AUDIO_EXTENSIONS);
/** audio converter also accepts video files (extract audio) */
export const audioOrVideoUpload = buildMulterOptions(Number(process.env.MAX_VIDEO_MB) || 100, [...AUDIO_EXTENSIONS, ...VIDEO_EXTENSIONS]);
