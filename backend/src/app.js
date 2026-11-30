import express from 'express';
import cors from 'cors';
import { createParseRouter } from './routes/parseRoutes.js';
import {
  createCustomerRouter,
  createDashboardRouter,
  createTransactionRouter,
} from './routes/transactionRoutes.js';

export function createApp({ store, corsOrigin = '*' }) {
  const app = express();

  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'bolobuddy-backend',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/parse', createParseRouter());
  app.use('/api/transactions', createTransactionRouter(store));
  app.use('/api/dashboard', createDashboardRouter(store));
  app.use('/api/customers', createCustomerRouter(store));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not Found', message: 'Route does not exist.' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const status = err.statusCode || 500;
    res.status(status).json({
      error: status >= 500 ? 'Internal Server Error' : 'Bad Request',
      message: err.message || 'An unexpected error occurred.',
    });
  });

  return app;
}
