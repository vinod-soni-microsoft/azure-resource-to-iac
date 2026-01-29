// Load config first to initialize environment variables
import './config.js';

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';

import logger from './lib/logger.js';
import { authMiddleware } from './lib/auth.js';

// Routes
import healthzRouter from './routes/healthz.js';
import resourceGroupsRouter from './routes/resourceGroups.js';
import resourcesRouter from './routes/resources.js';
import generateRouter from './routes/generate.js';
import downloadRouter from './routes/download.js';

const app = express();
const port = config.port;

// Middleware
app.use(helmet());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// CORS
app.use(cors({
  origin: config.allowedOrigins,
  credentials: true
}));

// Logging
app.use(pinoHttp({ logger }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});

app.use('/api/', limiter);

// Routes
app.use('/api/healthz', healthzRouter);
app.use('/api/resourceGroups', authMiddleware, resourceGroupsRouter);
app.use('/api/resources', authMiddleware, resourcesRouter);
app.use('/api/generate', authMiddleware, generateRouter);
app.use('/api/download', downloadRouter); // No auth required for download with session ID

// Error handling
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error({ err, req }, 'Unhandled error');

  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(config.nodeEnv === 'development' && { stack: err.stack })
  });
});

// Start server
app.listen(port, () => {
  logger.info(`Server running on port ${port}`);
  logger.info({ environment: config.nodeEnv }, 'Environment');
});

export default app;
