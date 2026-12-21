import { ComponentsRepository } from './components.repository';
import { ComponentRegistrySync } from './component-registry-sync';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ComponentDefinition,
  ComponentSchema,
} from './schemas/component.schema';
import { ComponentsService } from './components.service';
import { ComponentsController } from './components.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ComponentDefinition.name, schema: ComponentSchema },
    ]),
  ],
  controllers: [ComponentsController],
  providers: [ComponentsService, ComponentsRepository, ComponentRegistrySync],
  exports: [ComponentsService],
})
export class ComponentsModule {}
