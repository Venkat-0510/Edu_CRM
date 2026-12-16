import { Module, forwardRef } from '@nestjs/common';
import { StudentsController } from './students.controller';
import { StudentsService } from './students.service';
import { AdmissionsModule } from '../../admissions/admissions/admissions.module';

@Module({
  imports: [forwardRef(() => AdmissionsModule)],
  controllers: [StudentsController],
  providers: [StudentsService],
  exports: [StudentsService],
})
export class StudentsModule {}
