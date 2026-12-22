import jwt, { type JwtPayload } from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

export interface AppJwtPayload extends JwtPayload {
  id: string;
  email: string;
  username?: string;
  type: 'access' | 'refresh';
}

const getJwtSecret = (): string => {
  const secret =
    process.env.JWT_SECRET?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!secret) {
    throw new Error('JWT_SECRET is not configured.');
  }
  return secret;
};

export const signAccessToken = (payload: {
  id: string;
  email: string;
  username?: string;
}): string =>
  jwt.sign({ ...payload, type: 'access' }, getJwtSecret(), { expiresIn: '4h' });

export const signRefreshToken = (payload: {
  id: string;
  email: string;
}): string =>
  jwt.sign({ ...payload, type: 'refresh' }, getJwtSecret(), { expiresIn: '30d' });

export const verifyToken = (token: string): AppJwtPayload | null => {
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (typeof decoded === 'object' && decoded !== null && 'id' in decoded) {
      return decoded as AppJwtPayload;
    }
    return null;
  } catch {
    return null;
  }
};
