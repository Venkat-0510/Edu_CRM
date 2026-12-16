import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageService } from './storage.service';
import { S3Service } from './s3.service';
import { LocalStorageService } from './local-storage.service';
import { UploadsController } from './uploads.controller';

@Module({
  controllers: [UploadsController],
  providers: [
    {
      provide: StorageService,
      useFactory: (configService: ConfigService) => {
        const accessKeyId = configService.get<string>('aws.accessKeyId');
        const secretAccessKey = configService.get<string>('aws.secretAccessKey');
        const isAwsConfigured =
          accessKeyId &&
          secretAccessKey &&
          accessKeyId !== 'your_access_key_id' &&
          secretAccessKey !== 'your_secret_access_key';
        if (isAwsConfigured) {
          return new S3Service(configService);
        } else {
          return new LocalStorageService(configService);
        }
      },
      inject: [ConfigService],
    },
  ],
  exports: [StorageService],
})
export class StorageModule {}
