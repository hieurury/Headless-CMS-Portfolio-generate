import { Module } from '@nestjs/common';
import { ContentModule } from '../content/content.module';
import { DynamicLayouts } from './dynamic-layouts';

@Module({
  imports: [ContentModule],
  providers: [DynamicLayouts],
  exports: [DynamicLayouts],
})
export class DynamicModule {}
