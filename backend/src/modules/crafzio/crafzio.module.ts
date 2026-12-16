import { Module } from '@nestjs/common';
import { CrafzioController } from './controllers/crafzio.controller';
import { CrafzioService } from './services/crafzio.service';
import { DatabaseModule } from '../../database/database.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [DatabaseModule, ConfigModule],
  controllers: [CrafzioController],
  providers: [CrafzioService],
  exports: [CrafzioService],
})
export class CrafzioModule {}
