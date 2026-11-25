import fs from 'fs';
import crypto from 'crypto';

export interface FileSignatureValidation {
  isValid: boolean;
  detectedType: 'pdf' | 'docx' | 'doc' | 'unknown';
  mimeType: string;
  error?: string;
}

/**
 * Validates the file signature (magic bytes) directly from the storage disk
 * to prevent MIME-type spoofing or executing uploaded malicious binaries.
 */
export async function validateFileSignature(filePath: string): Promise<FileSignatureValidation> {
  if (!fs.existsSync(filePath)) {
    return {
      isValid: false,
      detectedType: 'unknown',
      mimeType: 'unknown',
      error: 'File does not exist on disk',
    };
  }

  const stat = fs.statSync(filePath);
  if (stat.size === 0) {
    return {
      isValid: false,
      detectedType: 'unknown',
      mimeType: 'unknown',
      error: 'Uploaded file is 0 bytes (empty file)',
    };
  }

  // Read first 8 bytes for magic numbers
  const buffer = Buffer.alloc(8);
  const fd = fs.openSync(filePath, 'r');
  try {
    fs.readSync(fd, buffer, 0, 8, 0);
  } finally {
    fs.closeSync(fd);
  }

  // PDF magic bytes: %PDF- (0x25, 0x50, 0x44, 0x46, 0x2D)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return {
      isValid: true,
      detectedType: 'pdf',
      mimeType: 'application/pdf',
    };
  }

  // DOCX / ZIP container magic bytes: PK\x03\x04 (0x50, 0x4B, 0x03, 0x04)
  if (
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  ) {
    return {
      isValid: true,
      detectedType: 'docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    };
  }

  // Legacy Word DOC: D0 CF 11 E0 A1 B1 1A E1
  if (
    buffer[0] === 0xd0 &&
    buffer[1] === 0xcf &&
    buffer[2] === 0x11 &&
    buffer[3] === 0xe0
  ) {
    return {
      isValid: true,
      detectedType: 'doc',
      mimeType: 'application/msword',
    };
  }

  return {
    isValid: false,
    detectedType: 'unknown',
    mimeType: 'application/octet-stream',
    error: 'File signature does not match PDF or DOCX binary specification',
  };
}

/**
 * Computes a SHA-256 checksum of the file to prevent duplicate resume processing.
 */
export function computeFileHash(filePath: string): string {
  const fileBuffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(fileBuffer).digest('hex');
}
