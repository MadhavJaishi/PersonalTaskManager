import type { NextFunction, Request, Response } from 'express';
import type { CookieOptions } from 'express';
import supabase from '../../utils/supabase.ts';
import { signAccessToken, verifyToken } from '../../utils/jwt.ts';
import type { AuthUser } from '../../types/models.ts';

const getCookieOptions = (maxAge: number): CookieOptions => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge,
});

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void | Response> {
  let access = req.cookies?.sb_access as string | undefined;
  const refresh = req.cookies?.sb_refresh as string | undefined;

  if (!access && req.headers.authorization?.startsWith('Bearer ')) {
    access = req.headers.authorization.split(' ')[1];
  }

  if (!access && !refresh) {
    return res.status(401).json({ error: 'Not Authenticated' });
  }

  if (access) {
    const decoded = verifyToken(access);
    if (decoded?.id && decoded.type === 'access') {
      req.user = {
        id: decoded.id,
        email: decoded.email,
        username: decoded.username,
      };
      return next();
    }

    // Fallback for legacy Supabase tokens
    const { data: accessData } = await supabase.auth.getUser(access);
    if (accessData?.user) {
      req.user = {
        id: accessData.user.id,
        email: accessData.user.email || '',
      };
      return next();
    }
  }

  if (refresh) {
    const decodedRefresh = verifyToken(refresh);
    if (decodedRefresh?.id && decodedRefresh.type === 'refresh') {
      const refreshedUser: AuthUser = {
        id: decodedRefresh.id,
        email: decodedRefresh.email,
      };
      const newAccess = signAccessToken(refreshedUser);
      res.cookie('sb_access', newAccess, getCookieOptions(1000 * 60 * 60 * 4));
      req.user = refreshedUser;
      return next();
    }

    const { data: refreshData, error: refreshError } =
      await supabase.auth.refreshSession({ refresh_token: refresh });
    if (refreshError || !refreshData?.session) {
      return res.status(401).json({ error: 'Session Expired' });
    }

    const newSession = refreshData.session;

    res.cookie(
      'sb_access',
      newSession.access_token,
      getCookieOptions(1000 * 60 * 60 * 4)
    );
    res.cookie(
      'sb_refresh',
      newSession.refresh_token,
      getCookieOptions(1000 * 60 * 60 * 24 * 30)
    );
    req.user = {
      id: newSession.user.id,
      email: newSession.user.email || '',
    };
    return next();
  }

  return res.status(401).json({ error: 'Not Authenticated' });
}
