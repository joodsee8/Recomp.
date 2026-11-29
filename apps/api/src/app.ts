import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import routes from './routes';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.middleware';
import { AppError } from './utils/AppError';

/**
 * Límite de intentos en /api/auth (registro y login): 30 intentos por IP
 * cada 15 minutos. Sin esto, cualquiera puede probar contraseñas sin freno.
 * Cuando se alcanza, se devuelve un 429 con el mismo formato de error del
 * resto de la API (vía next(AppError), no la respuesta plana del limiter).
 */
const limitadorAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError(429, 'Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.'));
  }
});

export function crearApp(): Application {
  const app = express();

  // helmet: headers de seguridad (X-Content-Type-Options, CSP básica, etc.)
  app.use(helmet());
  app.use(cors({ origin: env.clientOrigin, credentials: true }));
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', entorno: env.nodeEnv });
  });

  // El limitador va ANTES de montar las rutas, para que cubra /api/auth/*.
  app.use('/api/auth', limitadorAuth);
  app.use('/api', routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
