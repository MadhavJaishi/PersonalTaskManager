import express, { type Request, type Response, type Router as ExpressRouter } from 'express';
import supabase from '../../utils/supabase.ts';
import { getErrorMessage } from '../../utils/error.ts';
import type { ReflectionRow } from '../../types/models.ts';

const Router: ExpressRouter = express.Router();

interface AddReflectionBody {
  user_id?: string;
  content?: string;
  mood?: string;
  date?: string;
}

interface UpdateReflectionBody {
  content?: string;
  mood?: string;
}

Router.post(
  '/addReflection',
  async (
    req: Request<Record<string, never>, unknown, AddReflectionBody>,
    res: Response
  ) => {
    try {
      const { user_id, content, mood, date } = req.body;
      const effectiveUserId = req.user?.id || user_id;
      const reflectionDate = date || new Date().toISOString();

      const { data, error } = await supabase
        .from('reflections')
        .insert([{ user_id: effectiveUserId, content, mood, date: reflectionDate }])
        .select()
        .single<ReflectionRow>();

      if (error) return res.status(400).json({ error: error.message });
      return res.json({ reflection: data });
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
      let query = supabase.from('reflections').select('*');
      if (userId) query = query.eq('user_id', userId);

      const { data, error } = await query
        .order('date', { ascending: false })
        .returns<ReflectionRow[]>();

      if (error) return res.status(400).json({ error: error.message });
      return res.json({ reflections: data || [] });
    } catch (err: unknown) {
      return res.status(500).json({ error: getErrorMessage(err) });
    }
  }
);

Router.put(
  '/:id',
  async (
    req: Request<{ id: string }, unknown, UpdateReflectionBody>,
    res: Response
  ) => {
    try {
      const { id } = req.params;
      const { content, mood } = req.body;

      const { data, error } = await supabase
        .from('reflections')
        .update({ content, mood })
        .eq('id', id)
        .select()
        .single<ReflectionRow>();

      if (error) return res.status(400).json({ error: error.message });
      return res.json({ reflection: data });
    } catch (err: unknown) {
      return res.status(500).json({ error: getErrorMessage(err) });
    }
  }
);

Router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('reflections').delete().eq('id', id);

    if (error) return res.status(400).json({ error: error.message });
    return res.json({ success: true, message: 'Reflection deleted' });
  } catch (err: unknown) {
    return res.status(500).json({ error: getErrorMessage(err) });
  }
});

export default Router;
