import axios from 'axios';
import express, { type Request, type Response, type Router as ExpressRouter } from 'express';
import { getErrorMessage } from '../../utils/error.ts';
import type { Quote } from '../../types/models.ts';

const Router: ExpressRouter = express.Router();

let cachedQuote: Quote | null = null;
let lastCachedDate = '';

Router.get('/quoteOfTheDay', async (_req: Request, res: Response) => {
  try {
    const today = new Date().toDateString();
    if (cachedQuote === null || lastCachedDate !== today) {
      const response = await axios.get<Quote>('https://dummyjson.com/quotes/random');
      if (!response.data) {
        return res.status(400).json({ error: 'Failed to fetch quote' });
      }
      cachedQuote = response.data;
      lastCachedDate = today;
    }

    return res.json({ quote: cachedQuote });
  } catch (error: unknown) {
    return res.status(500).json({ error: getErrorMessage(error) });
  }
});

export default Router;
