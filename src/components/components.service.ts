import { ComponentsRepository } from './components.repository';
import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { ComponentDocument } from './schemas/component.schema';
import { CreateComponentDto } from './dto/create-component.dto';
import { UpdateComponentDto } from './dto/update-component.dto';
@Injectable()
export class ComponentsService {
  constructor(private readonly components: ComponentsRepository) {}
  findAll() {
    return this.components.findAll();
  }
  async findByType(type: string): Promise<ComponentDocument> {
    const component = await this.components.findByType(type.toLowerCase());
    if (!component) {
      throw new NotFoundException(`Component type "${type}" is not registered`);
    }
    return component;
  }

  async create(dto: CreateComponentDto): Promise<ComponentDocument> {
    const existing = await this.components.findByType(dto.type);
    if (existing) {
      throw new ConflictException(
        `Component type "${dto.type}" is already registered`,
      );
    }

    return this.components.create(dto);
  }

  async update(
    type: string,
    dto: UpdateComponentDto,
  ): Promise<ComponentDocument> {
    const component = await this.findByType(type);

    if (component.isBuiltIn && dto.type && dto.type !== component.type) {
      throw new ForbiddenException(
        'Cannot change the type of a built-in component',
      );
    }

    return this.components.update(component, dto);
  }

  async remove(type: string): Promise<{ deleted: boolean }> {
    const component = await this.findByType(type);

    if (component.isBuiltIn) {
      throw new ForbiddenException(
        `Built-in component "${type}" cannot be deleted`,
      );
    }

    await this.components.remove(component);
    return { deleted: true };
  }
}
