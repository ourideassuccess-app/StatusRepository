import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { ContentController } from './content.controller';
import { AdminController } from './admin.controller';
import { MediaController } from './media.controller';
@Module({ controllers: [HealthController, ContentController, AdminController, MediaController] })
export class AppModule {}
