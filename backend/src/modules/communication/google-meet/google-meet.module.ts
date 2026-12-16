import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../database/prisma.module';
import { GoogleMeetService } from './google-meet.service';
import { GoogleMeetController } from './google-meet.controller';

@Module({
  imports: [PrismaModule],
  controllers: [GoogleMeetController],
  providers: [GoogleMeetService],
  exports: [GoogleMeetService],
})
export class GoogleMeetModule {}

