import { Module } from '@nestjs/common';
import { MastersController } from './controllers/masters.controller';
import { MastersService } from './services/masters.service';
import { PrismaModule } from '../../../database/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [MastersController],
  providers: [MastersService],
  exports: [MastersService],
})
export class MastersModule {}
