import { ComponentsRepository } from './components.repository';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  BUILT_IN_COMPONENTS,
  REMOVED_COMPONENT_TYPES,
} from './registry/component-registry';
@Injectable()
export class ComponentRegistrySync implements OnModuleInit {
  private readonly logger = new Logger(ComponentRegistrySync.name);
  constructor(private readonly components: ComponentsRepository) {}
  /**
   * On startup:
   * 1. Remove any stale component definitions that were deleted from the registry
   * 2. Upsert (insert if new) all current built-in components
   */
  async onModuleInit() {
    this.logger.log('Syncing built-in component registry...');

    // ── Step 1: Purge removed component types ────────────────────────────────
    if (REMOVED_COMPONENT_TYPES.length > 0) {
      const purged = await this.components.purge(REMOVED_COMPONENT_TYPES);
      if (purged.deletedCount > 0) {
        this.logger.log(
          `🗑  Purged ${purged.deletedCount} removed component definition(s): ${REMOVED_COMPONENT_TYPES.filter((_, i) => i < 5).join(', ')}…`,
        );
      }
    }

    // ── Step 2: Seed / upsert built-in components ─────────────────────────
    let seeded = 0;
    for (const component of BUILT_IN_COMPONENTS) {
      const result = await this.components.insertMissing(component);
      if (!result) seeded++;
    }

    if (seeded > 0) {
      this.logger.log(
        `✅ Seeded ${seeded} new built-in component(s) into registry`,
      );
    } else {
      this.logger.log('✅ Component registry already up to date');
    }
  }
}
