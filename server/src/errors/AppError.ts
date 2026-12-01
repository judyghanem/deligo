import type { ProcName } from '../db/procedures';
import { friendlyMessage, type FriendlyMessage } from './returnCodes';

/** An error with an HTTP status and a message that is safe to show the user. */
export class AppError extends Error {
  constructor(
    public status: number,
    public friendly: FriendlyMessage,
    public code?: number,
    public fields?: Record<string, string>,
  ) {
    super(friendly.message);
  }

  static notFound(what = 'This page') {
    return new AppError(404, { title: 'Not found', message: `${what} could not be found.` });
  }
  static forbidden(message = 'You do not have access to this.') {
    return new AppError(403, { title: 'Not allowed', message });
  }
  static unauthorized() {
    return new AppError(401, { title: 'Please log in', message: 'Your session has ended.', fix: 'Log in again to continue.' });
  }
  static bad(title: string, message: string, fix?: string) {
    return new AppError(400, { title, message, fix });
  }
}

/** A Milestone 2 procedure returned a non-zero code. */
export class ProcError extends AppError {
  constructor(public proc: ProcName, rc: number, hint?: string) {
    super(422, friendlyMessage(proc, rc, hint), rc);
  }
}

/** Throw unless the procedure succeeded. */
export function ensureOk(proc: ProcName, rc: number, hint?: string) {
  if (rc !== 0) throw new ProcError(proc, rc, hint);
}
