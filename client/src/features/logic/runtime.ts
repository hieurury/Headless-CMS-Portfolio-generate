import { createContext } from 'react';
import type { LogicEvent, RuntimeState } from './engine';

export const LogicContext = createContext<{
  state: RuntimeState;
  events: Map<string, 'click' | 'change'>;
  dispatch: (event: LogicEvent) => void;
} | null>(null);
