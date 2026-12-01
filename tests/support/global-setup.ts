// Before the run: remove test rows left by an earlier run that was interrupted.
import { sweepLeftovers } from './test-data';

export default async function globalSetup(): Promise<void> {
  await sweepLeftovers('before the run');
}
