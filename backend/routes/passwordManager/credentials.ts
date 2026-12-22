import express, { type Request, type Response, type Router as ExpressRouter } from 'express';
import supabase from '../../utils/supabase.js';
import { getErrorMessage } from '../../utils/error.js';
import type { CredentialRow } from '../../types/models.js';

const Router: ExpressRouter = express.Router();

interface AddCredentialBody {
  user_id?: string;
  app?: string;
  username?: string;
  password?: string;
}

interface EditCredentialBody {
  app?: string;
  username?: string;
  password?: string;
}

Router.get(
  '/:user_id?',
  async (
    req: Request<{ user_id?: string }, unknown, unknown, { user_id?: string }>,
    res: Response
  ) => {
    try {
      const userId = req.user?.id || req.params.user_id || req.query.user_id;

      let query = supabase.from('credentials').select('*');
      if (userId) {
        query = query.eq('user_id', userId);
      }

      const { data, error } = await query
        .order('created_at', { ascending: false })
        .returns<CredentialRow[]>();

      if (error) return res.status(400).json({ error: error.message });
      return res.json(data || []);
    } catch (err: unknown) {
      return res.status(500).json({ error: getErrorMessage(err) });
    }
  }
);

Router.post(
  '/addCredential',
  async (
    req: Request<Record<string, never>, unknown, AddCredentialBody>,
    res: Response
  ) => {
    try {
      const { user_id, app, username, password } = req.body;
      const effectiveUserId = req.user?.id || user_id;

      if (!app || !username || !password) {
        return res.status(400).json({
          error: 'App name, username/email, and password are required.',
        });
      }

      const { data, error } = await supabase
        .from('credentials')
        .insert([{ user_id: effectiveUserId, app, username, password }])
        .select()
        .single<CredentialRow>();

      if (error) return res.status(400).json({ error: error.message });
      return res.json(data);
    } catch (err: unknown) {
      return res.status(500).json({ error: getErrorMessage(err) });
    }
  }
);

Router.put(
  '/editCredential/:id',
  async (req: Request<{ id: string }, unknown, EditCredentialBody>, res: Response) => {
    try {
      const { id } = req.params;
      const { app, username, password } = req.body;

      const updateFields: Partial<Pick<CredentialRow, 'app' | 'username' | 'password'>> = {};
      if (app !== undefined) updateFields.app = app;
      if (username !== undefined) updateFields.username = username;
      if (password !== undefined) updateFields.password = password;

      const { data, error } = await supabase
        .from('credentials')
        .update(updateFields)
        .eq('id', id)
        .select()
        .single<CredentialRow>();

      if (error) return res.status(400).json({ error: error.message });
      return res.json(data);
    } catch (err: unknown) {
      return res.status(500).json({ error: getErrorMessage(err) });
    }
  }
);

Router.delete(
  '/deleteCredential/:id',
  async (req: Request<{ id: string }>, res: Response) => {
    try {
      const { id } = req.params;

      const { error } = await supabase
        .from('credentials')
        .delete()
        .eq('id', id);

      if (error) return res.status(400).json({ error: error.message });
      return res.json({
        success: true,
        message: 'Credential deleted successfully',
        id,
      });
    } catch (err: unknown) {
      return res.status(500).json({ error: getErrorMessage(err) });
    }
  }
);

export default Router;
