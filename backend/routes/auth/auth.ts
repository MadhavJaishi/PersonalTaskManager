import crypto from 'crypto';
import express, { type CookieOptions, type Request, type Response, type Router as ExpressRouter } from 'express';
import supabase from '../../utils/supabase.ts';
import { sendOtpEmail } from '../../utils/mailer.ts';
import { signAccessToken, signRefreshToken, verifyToken } from '../../utils/jwt.ts';
import { getErrorMessage } from '../../utils/error.ts';
import type { AuthUser, UserRow } from '../../types/models.ts';

const Router: ExpressRouter = express.Router();

const USERNAME_REGEX = /^[a-zA-Z0-9_.-]{3,30}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

interface OtpRecord {
  otpHash: string;
  expiresAt: number;
  attempts: number;
  flow: 'signup' | 'signin';
  username: string;
  userId: string | null;
}

interface SendOtpBody {
  flow?: 'signup' | 'signin';
  username?: unknown;
  email?: unknown;
  identifier?: unknown;
}

interface VerifyOtpBody {
  email?: unknown;
  otptoken?: unknown;
  username?: unknown;
}

interface UpdateUsernameBody {
  username?: unknown;
}

// In-memory OTP store keyed by normalized lowercase email
const otpStore = new Map<string, OtpRecord>();

const escapeLike = (value: string): string => value.replace(/[%_\\]/g, '\\$&');

const hashOtp = (email: string, otp: string): string =>
  crypto.createHash('sha256').update(`${email}:${otp}`).digest('hex');

const safeCompareHex = (a: string, b: string): boolean => {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const getCookieOptions = (maxAge: number): CookieOptions => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge,
});

const ensureAuthUserId = async (
  email: string,
  username?: string
): Promise<string> => {
  const { data: existingDbUser } = await supabase
    .from('users')
    .select('user_id')
    .ilike('email', escapeLike(email))
    .maybeSingle<Pick<UserRow, 'user_id'>>();

  if (existingDbUser?.user_id) {
    return existingDbUser.user_id;
  }

  const { data: createdData, error: createError } =
    await supabase.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: username ? { username } : undefined,
    });

  if (createdData?.user?.id) {
    return createdData.user.id;
  }

  if (createError) {
    const { data: listData } = await supabase.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    const matched = listData?.users?.find(
      (u) => u.email?.toLowerCase() === email.toLowerCase()
    );
    if (matched?.id) {
      return matched.id;
    }
    throw new Error(createError.message || 'Unable to provision user account.');
  }

  throw new Error('Unable to provision user account.');
};

// Step 1: Validate input and send OTP via Nodemailer
Router.post(
  '/send-otp',
  async (req: Request<Record<string, never>, unknown, SendOtpBody>, res: Response) => {
    const { flow, username, email, identifier } = req.body;
    const isSignup =
      flow === 'signup' || (flow !== 'signin' && Boolean(username && email));

    if (isSignup) {
      const trimmedUsername = typeof username === 'string' ? username.trim() : '';
      const normalizedEmail =
        typeof email === 'string' ? email.trim().toLowerCase() : '';

      if (!trimmedUsername) {
        return res.status(400).json({ error: 'Please enter a username.' });
      }
      if (!USERNAME_REGEX.test(trimmedUsername)) {
        return res.status(400).json({
          error:
            'Username must be 3-30 characters and contain only letters, numbers, underscores, dots, or hyphens.',
        });
      }
      if (!normalizedEmail) {
        return res.status(400).json({ error: 'Please enter an email address.' });
      }
      if (!EMAIL_REGEX.test(normalizedEmail)) {
        return res.status(400).json({ error: 'Please enter a valid email address.' });
      }

      const { data: existingUsername, error: usernameLookupError } = await supabase
        .from('users')
        .select('user_id')
        .ilike('username', escapeLike(trimmedUsername))
        .maybeSingle<Pick<UserRow, 'user_id'>>();

      if (usernameLookupError) {
        return res
          .status(500)
          .json({ error: 'Unable to validate username availability.' });
      }
      if (existingUsername) {
        return res.status(409).json({ error: 'Username already taken.' });
      }

      const { data: existingEmail, error: emailLookupError } = await supabase
        .from('users')
        .select('user_id')
        .ilike('email', escapeLike(normalizedEmail))
        .maybeSingle<Pick<UserRow, 'user_id'>>();

      if (emailLookupError) {
        return res
          .status(500)
          .json({ error: 'Unable to validate email availability.' });
      }
      if (existingEmail) {
        return res.status(409).json({
          error: 'Email already registered. Please use another email.',
        });
      }

      const otp = crypto.randomInt(100000, 1000000).toString();
      otpStore.set(normalizedEmail, {
        otpHash: hashOtp(normalizedEmail, otp),
        expiresAt: Date.now() + OTP_TTL_MS,
        attempts: 0,
        flow: 'signup',
        username: trimmedUsername,
        userId: null,
      });

      try {
        await sendOtpEmail({
          to: normalizedEmail,
          otp,
          username: trimmedUsername,
          flow: 'signup',
        });
      } catch (mailError: unknown) {
        otpStore.delete(normalizedEmail);
        return res.status(500).json({
          error: getErrorMessage(mailError, 'Failed to send verification code email.'),
        });
      }

      return res.json({
        ok: true,
        email: normalizedEmail,
        message: 'Verification code sent to your email.',
      });
    }

    // Signin: accept username only and send OTP to registered email
    const rawUsername =
      typeof username === 'string'
        ? username.trim()
        : typeof identifier === 'string'
        ? identifier.trim()
        : '';

    if (!rawUsername) {
      return res.status(400).json({ error: 'Please enter your username.' });
    }
    if (!USERNAME_REGEX.test(rawUsername)) {
      return res.status(400).json({
        error:
          'Username must be 3-30 characters and contain only letters, numbers, underscores, dots, or hyphens.',
      });
    }

    const { data: dbUser, error: lookupError } = await supabase
      .from('users')
      .select('user_id, email, username')
      .ilike('username', escapeLike(rawUsername))
      .maybeSingle<Pick<UserRow, 'user_id' | 'email' | 'username'>>();

    if (lookupError || !dbUser?.email) {
      return res.status(404).json({ error: 'Invalid username or account not found.' });
    }

    const registeredEmail = dbUser.email.trim().toLowerCase();
    const otp = crypto.randomInt(100000, 1000000).toString();

    otpStore.set(registeredEmail, {
      otpHash: hashOtp(registeredEmail, otp),
      expiresAt: Date.now() + OTP_TTL_MS,
      attempts: 0,
      flow: 'signin',
      username: dbUser.username || rawUsername,
      userId: dbUser.user_id || null,
    });

    try {
      await sendOtpEmail({
        to: registeredEmail,
        otp,
        username: dbUser.username || rawUsername,
        flow: 'signin',
      });
    } catch (mailError: unknown) {
      otpStore.delete(registeredEmail);
      return res.status(500).json({
        error: getErrorMessage(mailError, 'Failed to send verification code email.'),
      });
    }

    return res.json({
      ok: true,
      email: registeredEmail,
      message: 'Verification code sent to your registered email.',
    });
  }
);

// Step 2: Verify OTP and issue JWT session cookies
Router.post(
  '/verify-otp',
  async (req: Request<Record<string, never>, unknown, VerifyOtpBody>, res: Response) => {
    const { email, otptoken, username } = req.body;
    const normalizedEmail =
      typeof email === 'string' ? email.trim().toLowerCase() : '';
    const trimmedToken = typeof otptoken === 'string' ? otptoken.trim() : '';

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      return res
        .status(400)
        .json({ error: 'A valid email is required for verification.' });
    }
    if (!trimmedToken) {
      return res.status(400).json({ error: 'Please enter the verification code.' });
    }

    const record = otpStore.get(normalizedEmail);
    if (!record) {
      return res.status(400).json({
        error: 'Verification code expired or not found. Please request a new one.',
      });
    }

    if (Date.now() > record.expiresAt) {
      otpStore.delete(normalizedEmail);
      return res.status(400).json({
        error: 'Verification code has expired. Please request a new one.',
      });
    }

    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      otpStore.delete(normalizedEmail);
      return res.status(429).json({
        error: 'Too many invalid attempts. Please request a new code.',
      });
    }

    const candidateHash = hashOtp(normalizedEmail, trimmedToken);
    if (!safeCompareHex(candidateHash, record.otpHash)) {
      record.attempts += 1;
      return res.status(400).json({ error: 'Invalid verification code.' });
    }

    otpStore.delete(normalizedEmail);

    const resolvedUsername =
      typeof username === 'string' && username.trim()
        ? username.trim()
        : record.username;

    if (resolvedUsername && !USERNAME_REGEX.test(resolvedUsername)) {
      return res.status(400).json({
        error:
          'Username must be 3-30 characters and contain only letters, numbers, underscores, dots, or hyphens.',
      });
    }

    let userId = record.userId;
    try {
      if (!userId) {
        userId = await ensureAuthUserId(normalizedEmail, resolvedUsername);
      }
    } catch (provisionError: unknown) {
      return res.status(500).json({
        error: getErrorMessage(provisionError, 'Failed to initialize user account.'),
      });
    }

    const userPayload: { user_id: string; email: string; username?: string } = {
      user_id: userId,
      email: normalizedEmail,
    };
    if (resolvedUsername) {
      userPayload.username = resolvedUsername;
    }

    const { error: upsertError } = await supabase
      .from('users')
      .upsert(userPayload, { onConflict: 'user_id' });

    if (upsertError) {
      if (upsertError.code === '23505') {
        const detail = `${upsertError.message || ''} ${upsertError.details || ''}`.toLowerCase();
        if (detail.includes('username')) {
          return res.status(409).json({ error: 'Username already taken.' });
        }
        if (detail.includes('email')) {
          return res.status(409).json({
            error: 'Email already registered. Please use another email.',
          });
        }
        return res
          .status(409)
          .json({ error: 'Account with these details already exists.' });
      }
      return res.status(500).json({ error: 'Failed to save user profile.' });
    }

    const { data: dbUser } = await supabase
      .from('users')
      .select('*')
      .eq('user_id', userId)
      .single<UserRow>();

    const finalUser: AuthUser = {
      id: userId,
      email: normalizedEmail,
      username:
        dbUser?.username || resolvedUsername || normalizedEmail.split('@')[0],
    };

    const accessToken = signAccessToken(finalUser);
    const refreshToken = signRefreshToken({
      id: finalUser.id,
      email: finalUser.email,
    });

    res.cookie('sb_access', accessToken, getCookieOptions(1000 * 60 * 60 * 4));
    res.cookie(
      'sb_refresh',
      refreshToken,
      getCookieOptions(1000 * 60 * 60 * 24 * 30)
    );

    return res.json({
      ok: true,
      user: finalUser,
    });
  }
);

Router.get('/me', async (req: Request, res: Response) => {
  const access = req.cookies?.sb_access as string | undefined;
  const refresh = req.cookies?.sb_refresh as string | undefined;

  if (!access && !refresh) {
    return res.status(401).json({ error: 'Not Authenticated' });
  }

  if (access) {
    const decoded = verifyToken(access);
    if (decoded?.id && decoded.type === 'access') {
      const { data: dbUser } = await supabase
        .from('users')
        .select('*')
        .eq('user_id', decoded.id)
        .maybeSingle<UserRow>();

      return res.json({
        user: {
          id: decoded.id,
          email: dbUser?.email || decoded.email,
          username:
            dbUser?.username ||
            decoded.username ||
            decoded.email?.split('@')[0],
        },
      });
    }

    const { data: accessData } = await supabase.auth.getUser(access);
    if (accessData?.user) {
      const { data: dbUser } = await supabase
        .from('users')
        .select('*')
        .eq('user_id', accessData.user.id)
        .maybeSingle<UserRow>();

      return res.json({
        user: {
          id: accessData.user.id,
          email: accessData.user.email || '',
          username: dbUser?.username || accessData.user.email?.split('@')[0],
        },
      });
    }
  }

  if (refresh) {
    const decodedRefresh = verifyToken(refresh);
    if (decodedRefresh?.id && decodedRefresh.type === 'refresh') {
      const { data: dbUser } = await supabase
        .from('users')
        .select('*')
        .eq('user_id', decodedRefresh.id)
        .maybeSingle<UserRow>();

      const refreshedUser: AuthUser = {
        id: decodedRefresh.id,
        email: dbUser?.email || decodedRefresh.email,
        username: dbUser?.username || decodedRefresh.email?.split('@')[0],
      };

      const newAccessToken = signAccessToken(refreshedUser);
      res.cookie('sb_access', newAccessToken, getCookieOptions(1000 * 60 * 60 * 4));

      return res.json({ user: refreshedUser });
    }

    const { data: refreshData, error: refreshError } =
      await supabase.auth.refreshSession({ refresh_token: refresh });
    if (refreshError || !refreshData?.session) {
      return res.status(401).json({ error: 'Session expired' });
    }

    const newSession = refreshData.session;
    const { data: dbUser } = await supabase
      .from('users')
      .select('*')
      .eq('user_id', newSession.user.id)
      .maybeSingle<UserRow>();

    return res.json({
      user: {
        id: newSession.user.id,
        email: newSession.user.email || '',
        username: dbUser?.username || newSession.user.email?.split('@')[0],
      },
    });
  }

  return res.status(401).json({ error: 'Not Authenticated' });
});

Router.post(
  '/update-username',
  async (
    req: Request<Record<string, never>, unknown, UpdateUsernameBody>,
    res: Response
  ) => {
    const { username } = req.body;
    const trimmedUsername = typeof username === 'string' ? username.trim() : '';
    if (!USERNAME_REGEX.test(trimmedUsername)) {
      return res.status(400).json({ error: 'Invalid username format.' });
    }

    const { data: foundUser } = await supabase
      .from('users')
      .select('user_id')
      .ilike('username', escapeLike(trimmedUsername))
      .maybeSingle<Pick<UserRow, 'user_id'>>();

    if (foundUser) {
      return res
        .status(400)
        .json({ error: 'User already exists with this username' });
    }

    await supabase.from('users').update({ username: trimmedUsername });
    return res.json({ ok: true });
  }
);

Router.post('/logout', (_req: Request, res: Response) => {
  res.clearCookie('sb_access');
  res.clearCookie('sb_refresh');
  res.json({ ok: true });
});

export default Router;
