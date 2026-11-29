import * as fs from 'fs';

/**
 * Checks the real file content (magic bytes) instead of trusting the extension.
 * Kept dependency-free: the `file-type` package is ESM-only and the backend is CommonJS.
 */

export type FileKind = 'pdf' | 'ooxml' | 'ole' | 'text' | 'video' | 'audio';

const EXTENSION_KINDS: Record<string, FileKind[]> = {
  '.pdf': ['pdf'],
  '.docx': ['ooxml'],
  '.xlsx': ['ooxml'],
  '.pptx': ['ooxml'],
  '.doc': ['ole'],
  '.xls': ['ole'],
  '.ppt': ['ole'],
  '.txt': ['text'],
  '.mp4': ['video'],
  '.mov': ['video'],
  '.m4v': ['video'],
  '.webm': ['video'],
  '.mkv': ['video'],
  '.avi': ['video'],
  '.mp3': ['audio'],
  '.wav': ['audio'],
  '.ogg': ['audio'],
  '.opus': ['audio'],
  '.flac': ['audio'],
  '.m4a': ['video', 'audio'], // MP4 container
  '.aac': ['audio'],
};

function readHead(filePath: string, length = 64): Buffer {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buffer = Buffer.alloc(length);
    const bytesRead = fs.readSync(fd, buffer, 0, length, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    fs.closeSync(fd);
  }
}

function detect(head: Buffer): FileKind | null {
  // PDF may have a few junk bytes before the header; spec allows it within first 1024, 64 is enough in practice
  if (head.includes(Buffer.from('%PDF-'))) return 'pdf';
  if (head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04) return 'ooxml';
  if (head.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))) return 'ole';
  // ISO BMFF (mp4 / mov / m4v): "ftyp" at offset 4, or older QuickTime atoms
  const atom = head.subarray(4, 8).toString('latin1');
  if (['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip'].includes(atom)) return 'video';
  // Matroska / WebM (EBML)
  if (head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) return 'video';
  // Audio
  if (head.subarray(0, 3).toString('latin1') === 'ID3') return 'audio';
  if (head[0] === 0xff && (head[1] & 0xe0) === 0xe0) return 'audio'; // MPEG / ADTS frame sync
  if (head.subarray(0, 4).toString('latin1') === 'RIFF' && head.subarray(8, 12).toString('latin1') === 'WAVE') return 'audio';
  if (head.subarray(0, 4).toString('latin1') === 'OggS') return 'audio';
  if (head.subarray(0, 4).toString('latin1') === 'fLaC') return 'audio';
  // AVI: RIFF....AVI
  if (head.subarray(0, 4).toString('latin1') === 'RIFF' && head.subarray(8, 11).toString('latin1') === 'AVI') return 'video';
  // Text: no NUL bytes in the head
  if (head.length > 0 && !head.includes(0)) return 'text';
  if (head.length === 0) return 'text';
  return null;
}

export function contentMatchesExtension(filePath: string, extension: string): boolean {
  const expected = EXTENSION_KINDS[extension.toLowerCase()];
  if (!expected) return false;
  try {
    const kind = detect(readHead(filePath));
    return kind !== null && expected.includes(kind);
  } catch {
    return false;
  }
}
