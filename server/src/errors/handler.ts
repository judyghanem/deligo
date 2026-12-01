import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import type { ApiFailure } from '@deligo/shared';
import { AppError } from './AppError';

export function zodToFields(err: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join('.') || '_';
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

export const notFoundHandler: RequestHandler = (_req, res) => {
  const body: ApiFailure = { ok: false, title: 'Not found', message: 'This endpoint does not exist.' };
  res.status(404).json(body);
};

/** Turns every error into the ApiFailure envelope. Raw SQL errors never reach the client. */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof ZodError) {
    const body: ApiFailure = {
      ok: false,
      title: 'Please check your input',
      message: 'Some fields need your attention.',
      fields: zodToFields(err),
    };
    res.status(400).json(body);
    return;
  }
  if (err instanceof AppError) {
    const body: ApiFailure = { ok: false, code: err.code, ...err.friendly, fields: err.fields };
    res.status(err.status).json(body);
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ ok: false, title: 'Bad request', message: 'The request could not be read.' } satisfies ApiFailure);
    return;
  }
  // Unknown / SQL error: log the details on the server only.
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
  const body: ApiFailure = {
    ok: false,
    title: 'Something went wrong on our side',
    message: 'We could not complete this request. Nothing was changed.',
    fix: 'Please try again in a moment.',
  };
  res.status(500).json(body);
};
