import type { ComponentType, ReactNode } from 'react';

import type { FieldSchema } from '../../../../src/blocks/catalog';
export type { FieldSchema };

// ─── Registry Entry ───────────────────────────────────────────────────────────

/**
 * A registered component definition.
 * Each entry maps a string `type` to a React component + metadata for editor UI.
 */
export interface RegistryEntry {
  type: string;
  component: ComponentType<Record<string, unknown>>;
  displayName: string;
  description?: string;
  icon?: ReactNode;
  category: 'layout' | 'content' | 'media' | 'navigation' | 'form' | 'block';
  isAtom?: boolean;
  isContainer?: boolean;
  isInternal?: boolean;
  /**
   * When true, children are passed directly as the component's children
   * (no ContainerDropZone wrapper at this level).
   * Use for layout components like Columns where children must be direct
   * DOM children for CSS grid/flex to work correctly.
   * Each child is expected to be its own container with its own drop zone.
   */
  passChildrenDirect?: boolean;
  schema?: Record<string, FieldSchema>;
  defaultProps?: Record<string, unknown>;
  defaultChildren?: () => import('../types/layout.types').LayoutSection[];
}
