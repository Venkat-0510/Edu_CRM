import { Module, forwardRef } from '@nestjs/common';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { AdmissionsModule } from '../admissions/admissions.module';
import { StudentsModule } from '../students/students.module';
import { DatabaseModule } from '../../../database/database.module';
import { StorageModule } from '../../../storage/storage.module';

@Module({
  imports: [
    DatabaseModule,
    StorageModule,
    forwardRef(() => AdmissionsModule),
    forwardRef(() => StudentsModule),
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService],
  exports: [DocumentsService],
})
export class DocumentsModule {}

