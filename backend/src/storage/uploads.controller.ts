import {
  Controller,
  Post,
  Get,
  Query,
  Param,
  Res,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { StorageService } from './storage.service';
import { JwtAuthGuard } from '../modules/core/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../modules/core/auth/guards/permissions.guard';
import { Public, RequireAnyPermission } from '../common/decorators/permissions.decorator';

@ApiTags('Uploads')
@Controller('uploads')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UploadsController {
  constructor(private readonly storageService: StorageService) {}

  @RequireAnyPermission('documents.create', 'admissions.create', 'leads.create', 'users.create', 'masters.create', 'settings.edit')
  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a file' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file: any) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }
    const rawUrl = await this.storageService.uploadFile(file, 'profiles');
    
    // Generate view proxy URL for seamless public browser display
    let key = '';
    if (rawUrl.includes('amazonaws.com')) {
      try {
        const u = new URL(rawUrl);
        key = decodeURIComponent(u.pathname.replace(/^\/+/, ''));
      } catch {
        key = rawUrl;
      }
    }
    const port = process.env.PORT || 3001;
    const viewUrl = key
      ? `http://localhost:${port}/api/v1/uploads/view?key=${encodeURIComponent(key)}`
      : rawUrl;

    return {
      success: true,
      message: 'File uploaded successfully',
      url: viewUrl,
      rawUrl,
      key,
    };
  }

  @Public()
  @Get('view')
  @ApiOperation({ summary: 'Stream/view uploaded file publicly by key or url' })
  async viewFile(
    @Query('key') keyParam: string,
    @Query('url') urlParam: string,
    @Res() res: Response,
  ) {
    let fileKey = keyParam;
    if (!fileKey && urlParam) {
      try {
        if (urlParam.startsWith('http://') || urlParam.startsWith('https://')) {
          const u = new URL(urlParam);
          fileKey = decodeURIComponent(u.pathname.replace(/^\/+/, ''));
        } else {
          fileKey = urlParam;
        }
      } catch {
        fileKey = urlParam;
      }
    }

    if (!fileKey) {
      throw new BadRequestException('File key or url query parameter is required');
    }

    fileKey = fileKey.replace(/^\/+/, '');

    const fileData = await this.storageService.getFileStream(fileKey);
    if (!fileData) {
      throw new NotFoundException(`File not found: ${fileKey}`);
    }

    res.setHeader('Content-Type', fileData.contentType || 'application/octet-stream');
    if (fileData.contentLength) {
      res.setHeader('Content-Length', fileData.contentLength);
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    fileData.stream.pipe(res);
  }

  @Public()
  @Get('file/*')
  @ApiOperation({ summary: 'Stream uploaded file by relative path' })
  async viewFileByPath(@Param('0') subPath: string, @Res() res: Response) {
    if (!subPath) {
      throw new BadRequestException('File path is required');
    }
    const cleanPath = decodeURIComponent(subPath).replace(/^\/+/, '');
    const fileData = await this.storageService.getFileStream(cleanPath);
    if (!fileData) {
      throw new NotFoundException(`File not found: ${cleanPath}`);
    }

    res.setHeader('Content-Type', fileData.contentType || 'application/octet-stream');
    if (fileData.contentLength) {
      res.setHeader('Content-Length', fileData.contentLength);
    }
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    fileData.stream.pipe(res);
  }
}
