import { Request, Response, NextFunction } from 'express';
import { verifyFirebaseIdToken, AuthenticatedUser } from '../services/firebaseAdmin.js';

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

/**
 * Middleware that strictly requires a valid Firebase ID token.
 * Derives the verified customer UID from the cryptographic token.
 */
export async function requireFirebaseAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    res.status(401).json({
      error: 'Missing Authorization header with Firebase Bearer token',
      code: 'UNAUTHORIZED',
    });
    return;
  }

  try {
    const user = await verifyFirebaseIdToken(authHeader);
    (req as AuthenticatedRequest).user = user;
    next();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Invalid authentication token';
    res.status(401).json({
      error: message,
      code: 'UNAUTHORIZED',
    });
  }
}
