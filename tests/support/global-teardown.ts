// After the run: last chance to remove any test rows that are still recorded.
import { sweepLeftovers } from './test-data';

export default async function globalTeardown(): Promise<void> {
  await sweepLeftovers('after the run');
}
