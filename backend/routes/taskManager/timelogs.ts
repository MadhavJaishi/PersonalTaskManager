import express, { type Request, type Response, type Router as ExpressRouter } from 'express';
import supabase from '../../utils/supabase.js';
import { getErrorMessage } from '../../utils/error.js';
import type { TimelogRow } from '../../types/models.js';

const Router: ExpressRouter = express.Router();

interface AddTimelogBody {
  user_id?: string;
  task_id?: number;
  start_time?: string;
  end_time?: string;
  total_time?: number;
}

Router.post(
  '/',
  async (
    req: Request<Record<string, never>, unknown, AddTimelogBody>,
    res: Response
  ) => {
    try {
      const { user_id, task_id, start_time, end_time, total_time } = req.body;
      const effectiveUserId = req.user?.id || user_id;
      const date = new Date().toISOString();

      const { data, error } = await supabase
        .from('timelogs')
        .insert([
          { user_id: effectiveUserId, task_id, start_time, end_time, total_time, date },
        ])
        .select()
        .single<TimelogRow>();

      if (error) return res.status(400).json({ error: error.message });
      return res.json({ timelog: data });
    } catch (err: unknown) {
      return res.status(500).json({ error: getErrorMessage(err) });
    }
  }
);

Router.get(
  '/:user_id?',
  async (
    req: Request<{ user_id?: string }, unknown, unknown, { user_id?: string }>,
    res: Response
  ) => {
    try {
      const userId = req.user?.id || req.params.user_id || req.query.user_id;
      let query = supabase.from('timelogs').select('*');
      if (userId) query = query.eq('user_id', userId);

      const { data, error } = await query
        .order('date', { ascending: false })
        .returns<TimelogRow[]>();

      if (error) return res.status(400).json({ error: error.message });
      return res.json({ timelogs: data || [] });
    } catch (err: unknown) {
      return res.status(500).json({ error: getErrorMessage(err) });
    }
  }
);

export default Router;
