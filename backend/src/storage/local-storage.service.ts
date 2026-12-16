import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileStreamResult, StorageService } from './storage.service';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class LocalStorageService extends StorageService {
  private readonly logger = new Logger(LocalStorageService.name);
  private readonly uploadDir: string;

  constructor(private readonly configService: ConfigService) {
    super();
    this.uploadDir = path.resolve(process.cwd(), 'uploads');
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async uploadFile(file: any, folder = 'uploads'): Promise<string> {
    const targetFolder = path.join(this.uploadDir, folder);
    if (!fs.existsSync(targetFolder)) {
      fs.mkdirSync(targetFolder, { recursive: true });
    }

    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const originalName = file.originalname || 'file.png';
    const ext = path.extname(originalName);
    const filename = `${path.basename(originalName, ext).replace(/\s+/g, '-')}-${uniqueSuffix}${ext}`;
    const filePath = path.join(targetFolder, filename);

    try {
      await fs.promises.writeFile(filePath, file.buffer);
      const port = process.env.PORT || 3001;
      return `http://localhost:${port}/uploads/${folder}/${filename}`;
    } catch (error) {
      this.logger.error(`Local file upload failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  async deleteFile(fileKey: string): Promise<void> {
    let relativePath = fileKey;
    if (fileKey.startsWith('http://') || fileKey.startsWith('https://')) {
      try {
        const url = new URL(fileKey);
        relativePath = url.pathname.replace(/^\/uploads\//, '');
      } catch (err) {
        relativePath = fileKey;
      }
    }
    const filePath = path.join(this.uploadDir, relativePath);
    try {
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    } catch (error) {
      this.logger.error(`Local file delete failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getFileStream(fileKey: string): Promise<FileStreamResult | null> {
    let cleanKey = fileKey.replace(/^\/+/, '');
    if (cleanKey.startsWith('uploads/')) {
      cleanKey = cleanKey.replace(/^uploads\//, '');
    }
    const filePath = path.join(this.uploadDir, cleanKey);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const stats = fs.statSync(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const mimeMap: Record<string, string> = {
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.svg': 'image/svg+xml',
        '.webp': 'image/webp',
        '.gif': 'image/gif',
        '.pdf': 'application/pdf',
      };
      return {
        stream: fs.createReadStream(filePath),
        contentType: mimeMap[ext] || 'application/octet-stream',
        contentLength: stats.size,
      };
    }
    return null;
  }
}
