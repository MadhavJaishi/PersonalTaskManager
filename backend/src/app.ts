import express, { type Express } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import authRouter from '../routes/auth/auth.js';
import taskRouter from '../routes/taskManager/tasks.js';
import timelogRouter from '../routes/taskManager/timelogs.js';
import reflectionRouter from '../routes/taskManager/reflections.js';
import quoteRouter from '../routes/quotes/quotes.js';
import credentialRouter from '../routes/passwordManager/credentials.js';
import { authMiddleware } from '../routes/middlewares/authMiddleware.js';

dotenv.config();

const app: Express = express();
const port: number | string = process.env.PORT || 5001;

app.use(
  cors({
    origin: [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5174',
    ],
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
