import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import axios from 'axios';

import db from './database/connection.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import workspaceRoutes from './routes/workspace.js';
import geospatialRoutes from './routes/geospatial.js';
import optimizationRoutes from './routes/optimization.js';
import intelligenceRoutes from './routes/intelligence.js';
import errorHandler from './middleware/errorHandler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || process.env.GATEWAY_PORT || 3000;

app.use(helmet());
app.use(cors({
  origin: [
    process.env.CORS_ORIGIN || 'http://localhost:5173',
    'http://127.0.0.1:5173',
  ],
  credentials: true,
}));
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());

// Health check verifying PostgreSQL and downstream FastAPI microservices
app.get('/health', async (_req, res) => {
  let dbOk = false;
  try {
    await db.raw('SELECT 1');
    dbOk = true;
  } catch {
    dbOk = false;
  }

  const checkService = async (url) => {
    try {
      const r = await axios.get(`${url}/health`, { timeout: 2500 });
      return r.status === 200 ? 'ok' : 'degraded';
    } catch {
      return 'unreachable';
    }
  };

  const [geospatial, optimization, intelligence] = await Promise.all([
    checkService(process.env.GEOSPATIAL_SERVICE_URL || 'http://localhost:8001'),
    checkService(process.env.OPTIMIZATION_SERVICE_URL || 'http://localhost:8002'),
    checkService(process.env.INTELLIGENCE_SERVICE_URL || 'http://localhost:8003'),
  ]);

  res.status(dbOk ? 200 : 503).json({
    status: dbOk ? 'ok' : 'degraded',
    service: 'gateway',
    database: dbOk ? 'connected' : 'disconnected',
    services: { geospatial, optimization, intelligence },
    timestamp: new Date().toISOString(),
  });
});

// Canonical API v1 routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/workspace', workspaceRoutes);
app.use('/api/v1/geospatial', geospatialRoutes);
app.use('/api/v1/optimization', optimizationRoutes);
app.use('/api/v1/intelligence', intelligenceRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API route not found' } });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`RouteNinja Gateway running at http://localhost:${PORT}`);
});

export default app;
