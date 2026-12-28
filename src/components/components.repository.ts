import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  ComponentDefinition,
  ComponentDocument,
} from './schemas/component.schema';
import { CreateComponentDto } from './dto/create-component.dto';
import { UpdateComponentDto } from './dto/update-component.dto';
import type { BUILT_IN_COMPONENTS } from './registry/component-registry';

@Injectable()
export class ComponentsRepository {
  constructor(
    @InjectModel(ComponentDefinition.name)
    private readonly componentModel: Model<ComponentDocument>,
  ) {}

  purge(types: string[]) {
    return this.componentModel
      .deleteMany({ isBuiltIn: true, type: { $in: types } })
      .exec();
  }
  insertMissing(component: (typeof BUILT_IN_COMPONENTS)[number]) {
    // Starting Nest must not mark existing definitions as edited.
    const now = new Date();
    return this.componentModel
      .findOneAndUpdate(
        { type: component.type },
        { $setOnInsert: { ...component, createdAt: now, updatedAt: now } },
        { upsert: true, returnDocument: 'before', timestamps: false },
      )
      .exec();
  }
  async findAll(): Promise<ComponentDocument[]> {
    return this.componentModel.find().sort({ category: 1, name: 1 }).exec();
  }

  findByType(type: string) {
    return this.componentModel.findOne({ type }).exec();
  }
  create(dto: CreateComponentDto) {
    const component = new this.componentModel({ ...dto, isBuiltIn: false });
    return component.save();
  }

  update(component: ComponentDocument, dto: UpdateComponentDto) {
    Object.assign(component, dto);
    return component.save();
  }

  remove(component: ComponentDocument) {
    return this.componentModel.findByIdAndDelete(component._id).exec();
  }
}
