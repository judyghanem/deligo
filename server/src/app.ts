import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { config, isPrivateNetworkOrigin } from './config';
import { sessionMiddleware } from './auth/session';
import { authRouter } from './routes/auth.routes';
import { lookupRouter } from './routes/lookup.routes';
import { publicRouter } from './routes/public.routes';
import { customerRouter } from './routes/customer.routes';
import { partnerRouter } from './routes/partner.routes';
import { riderRouter } from './routes/rider.routes';
import { adminRouter } from './routes/admin.routes';
import {
  adminProfileRouter,
  customerProfileRouter,
  partnerProfileRouter,
  riderProfileRouter,
} from './routes/profile.routes';
import { errorHandler, notFoundHandler } from './errors/handler';
import { AppError } from './errors/AppError';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(sessionMiddleware);

  // CSRF defence: the session cookie is SameSite=Lax and the API only accepts JSON.
  // On top of that, reject state-changing requests that come from another origin.
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const origin = req.get('origin');
    if (origin && !config.allowedOrigins.has(origin) && !isPrivateNetworkOrigin(origin)) {
      return next(AppError.forbidden('Requests from other websites are not accepted.'));
    }
    if (!req.is('application/json') && req.headers['content-length'] && req.headers['content-length'] !== '0') {
      return next(new AppError(415, { title: 'Bad request', message: 'The API only accepts JSON.' }));
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, data: { status: 'up' } });
  });
  app.use('/api/auth', authRouter);
  app.use('/api/lookup', lookupRouter);
  app.use('/api/public', publicRouter);
  app.use('/api/customer', customerProfileRouter);
  app.use('/api/customer', customerRouter);
  app.use('/api/partner', partnerProfileRouter);
  app.use('/api/partner', partnerRouter); // Phase 3 - routes/partner.routes.ts
  app.use('/api/rider', riderProfileRouter);
  app.use('/api/rider', riderRouter); // Phase 4 - routes/rider.routes.ts
  app.use('/api/admin', adminProfileRouter);
  app.use('/api/admin', adminRouter); // Phase 5 - routes/admin.routes.ts

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}
