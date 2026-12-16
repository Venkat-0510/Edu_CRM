import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { FileStreamResult, StorageService } from './storage.service';
import { LocalStorageService } from './local-storage.service';

@Injectable()
export class S3Service extends StorageService {
  private readonly s3Client: S3Client;
  private readonly bucketName: string;
  private readonly logger = new Logger(S3Service.name);

  private readonly localStorageService: LocalStorageService;

  constructor(private readonly configService: ConfigService) {
    super();
    this.localStorageService = new LocalStorageService(this.configService);
    const region = this.configService.get<string>('aws.region');
    const accessKeyId = this.configService.get<string>('aws.accessKeyId');
    const secretAccessKey = this.configService.get<string>('aws.secretAccessKey');
    this.bucketName = this.configService.get<string>('aws.s3Bucket');

    if (accessKeyId && secretAccessKey) {
      this.s3Client = new S3Client({
        region,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
    } else {
      this.logger.warn('AWS credentials are not configured. S3 upload will be unavailable.');
    }
  }

  async uploadFile(file: any, folder = 'uploads'): Promise<string> {
    if (!this.s3Client) {
      this.logger.warn('S3 client not initialized. Falling back to local storage.');
      return this.localStorageService.uploadFile(file, folder);
    }

    const fileKey = `${folder}/${Date.now()}-${file.originalname}`;
    
    try {
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: fileKey,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );
      
      const region = this.configService.get<string>('aws.region');
      return `https://${this.bucketName}.s3.${region}.amazonaws.com/${fileKey}`;
    } catch (error) {
      this.logger.warn(`S3 upload failed (${error.message}). Falling back to local storage.`);
      return this.localStorageService.uploadFile(file, folder);
    }
  }

  async deleteFile(fileKey: string): Promise<void> {
    if (!this.s3Client) {
      return;
    }

    try {
      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: this.bucketName,
          Key: fileKey,
        }),
      );
    } catch (error) {
      this.logger.error(`S3 delete failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getFileStream(fileKey: string): Promise<FileStreamResult | null> {
    const cleanKey = fileKey.replace(/^\/+/, '');
    if (this.s3Client) {
      try {
        const response = await this.s3Client.send(
          new GetObjectCommand({
            Bucket: this.bucketName,
            Key: cleanKey,
          }),
        );
        return {
          stream: response.Body,
          contentType: response.ContentType || 'application/octet-stream',
          contentLength: response.ContentLength,
        };
      } catch (error) {
        this.logger.warn(`S3 getFileStream failed for key "${cleanKey}": ${error.message}. Checking local storage fallback.`);
      }
    }
    return this.localStorageService.getFileStream(cleanKey);
  }
}
