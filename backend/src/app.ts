import express, { type Express } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import authRouter from '../routes/auth/auth.ts';
import taskRouter from '../routes/taskManager/tasks.ts';
import timelogRouter from '../routes/taskManager/timelogs.ts';
import reflectionRouter from '../routes/taskManager/reflections.ts';
import quoteRouter from '../routes/quotes/quotes.ts';
import credentialRouter from '../routes/passwordManager/credentials.ts';
import { authMiddleware } from '../routes/middlewares/authMiddleware.ts';

dotenv.config();

const app: Express = express();
const port: number | string = process.env.PORT || 5001;

const allowedOrigins = new Set(
  [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    ...(process.env.FRONTEND_URL
      ? process.env.FRONTEND_URL.split(',').map((o) => o.trim()).filter(Boolean)
      : []),
  ]
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.has(origin) ||
        /^https:\/\/[a-z0-9-]+\.netlify\.app$/i.test(origin)
      ) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.use('/auth', authRouter);

app.use('/tasks', authMiddleware, taskRouter);
app.use('/timelogs', authMiddleware, timelogRouter);
app.use('/reflections', authMiddleware, reflectionRouter);
app.use('/quotes', quoteRouter);
app.use('/credentials', authMiddleware, credentialRouter);

app.listen(port, () => {
  console.log(`Backend server running on port ${port}`);
});
