import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import * as fs from 'fs';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Configure request body payload limits (50mb) for media headers, templates, documents, and bulk operations
  app.use(
    json({
      limit: '50mb',
      verify: (req: any, _res: any, buf: Buffer) => {
        req.rawBody = buf;
      },
    }),
  );
  app.use(urlencoded({ extended: true, limit: '50mb' }));

  // Serve static assets from candidate upload directories
  const candidateUploadDirs = [
    join(process.cwd(), 'uploads'),
    join(process.cwd(), 'backend', 'uploads'),
    join(__dirname, '..', '..', 'uploads'),
    join(__dirname, '..', '..', 'backend', 'uploads'),
  ];
  const registeredUploadDirs = new Set<string>();
  for (const dir of candidateUploadDirs) {
    if (fs.existsSync(dir) && !registeredUploadDirs.has(dir)) {
      registeredUploadDirs.add(dir);
      app.useStaticAssets(dir, {
        prefix: '/uploads/',
      });
    }
  }

  // Explicit fallback handler for /uploads requests to guarantee file resolution across root/backend paths
  app.use('/uploads', (req: any, res: any, next: any) => {
    try {
      const rawPath = decodeURIComponent((req.path || '').replace(/^\//, ''));
      for (const dir of registeredUploadDirs) {
        const fullPath = join(dir, rawPath);
        if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
          return res.sendFile(fullPath);
        }
      }
    } catch (err) {}
    next();
  });

  // Set global API prefix
  app.setGlobalPrefix('api/v1');

  // Enable CORS with dynamic origin matching and wildcard allowed headers for ngrok tunnels
  app.enableCors({
    origin: (origin, callback) => callback(null, true),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: '*',
    exposedHeaders: ['*'],
  });

  // Enable global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Set up Swagger API documentation
  const config = new DocumentBuilder()
    .setTitle('Education CRM API')
    .setDescription('The API documentation for the Education CRM SaaS Platform')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}/api/v1`);
  console.log(`Swagger documentation is available at: http://localhost:${port}/api/docs`);
}
bootstrap();
