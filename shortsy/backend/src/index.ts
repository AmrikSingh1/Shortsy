import dotenv from 'dotenv';
// IMPORTANT: Load environment variables FIRST before importing anything else
dotenv.config();

import express from 'express';
import cors from 'cors';
import pasteUrlRouter from './routes/paste-url';
import processRouter from './routes/process';
import jobsRouter from './routes/jobs';

const app = express();
const PORT = process.env.BACKEND_PORT || 3001;

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173'],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api', pasteUrlRouter);
app.use('/api', processRouter);
app.use('/api', jobsRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`🚀 Shortsy Backend running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/health`);
});

export default app;

