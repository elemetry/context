import { createContext } from '@elemetry/context';

/**
 * The shape of our counter context data
 */
export interface CounterData {
  count: number;
  label: string;
}

/**
 * Create the counter context with an initial value
 */
export const counterContext = createContext<CounterData>('counter-context', {
  count: 0,
  label: 'Counter',
});
