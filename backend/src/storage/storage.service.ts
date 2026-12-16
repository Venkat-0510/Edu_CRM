import { Injectable } from '@nestjs/common';

export interface FileStreamResult {
  stream: any;
  contentType: string;
  contentLength?: number;
}

@Injectable()
export abstract class StorageService {
  abstract uploadFile(file: any, folder?: string): Promise<string>;
  abstract deleteFile(fileKey: string): Promise<void>;
  abstract getFileStream(fileKey: string): Promise<FileStreamResult | null>;
}
