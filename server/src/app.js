import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { GLOBAL_RATE_LIMIT } from './config/constants.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { geoRouter } from './routes/geo.js';
import { householdsRouter } from './routes/households.js';
import { sharedRouter } from './routes/shared.js';

export const app = express();

// Trust reverse proxy (e.g. Vercel, Railway, Render, Nginx) so rate limiting works accurately behind proxies
app.set('trust proxy', 1);

// Correlation ID on every request/response
app.use(requestIdMiddleware);

// Security headers
app.use(helmet());

// Allowed origins support comma-separated list or single origin
const allowedOrigins = (env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter((o) => Boolean(o) && !(env.NODE_ENV === 'production' && o === '*'));

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, Supertest)
      if (!origin || allowedOrigins.includes(origin) || (env.NODE_ENV !== 'production' && allowedOrigins.includes('*'))) {
        return callback(null, true);
      }
      const corsErr = new Error(`CORS blocked for origin: ${origin}`);
      corsErr.statusCode = 403;
      corsErr.code = 'CORS_FORBIDDEN';
      corsErr.isOperational = true;
      return callback(corsErr);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

// Body parser with strict size limit
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Global rate limiting
const limiter = rateLimit({
  windowMs: GLOBAL_RATE_LIMIT.windowMs,
  max: GLOBAL_RATE_LIMIT.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      message: 'Too many requests from this IP, please try again after 15 minutes.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
});
app.use(limiter);

// Health check endpoint (always public)
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'saans-api',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API routes
app.use('/api/geo', geoRouter);
app.use('/api/households', householdsRouter);
app.use('/api/shared', sharedRouter);

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: `Cannot ${req.method} ${req.originalUrl}`,
      code: 'NOT_FOUND',
    },
  });
});

// Centralized error handler
app.use(errorHandler);
