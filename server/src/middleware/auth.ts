import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';

export type UserRole = 'user' | 'admin' | 'moderator';

export interface AuthUserPayload {
  userId: string;
  id?: string;
  email: string;
  role: UserRole;
  name?: string;
}

export interface AuthRequest extends Request {
  user?: AuthUserPayload;
}

/**
 * Strict JWT Authentication Middleware.
 * Rejects missing, malformed, or expired Bearer tokens with 401 Unauthorized.
 */
export const requireAuth = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      statusCode: 401,
      error: 'Unauthorized',
      message: 'Authentication token is required (Authorization: Bearer <token>).',
    });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({
      success: false,
      statusCode: 401,
      error: 'Unauthorized',
      message: 'Bearer token cannot be empty.',
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, ENV.JWT_SECRET) as Partial<AuthUserPayload>;
    if (!decoded.userId && !decoded.id) {
      res.status(401).json({
        success: false,
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Invalid token payload.',
      });
      return;
    }

    const userId = String(decoded.userId || decoded.id);
    req.user = {
      userId,
      id: userId,
      email: decoded.email || 'user@safetrip.app',
      role: (decoded.role as UserRole) || 'user',
      name: decoded.name,
    };
    next();
  } catch (err: any) {
    res.status(401).json({
      success: false,
      statusCode: 401,
      error: 'Unauthorized',
      message: err?.name === 'TokenExpiredError' ? 'Authentication token expired.' : 'Invalid authentication token.',
    });
  }
};

/**
 * Optional JWT Authentication Middleware for guest-capable read endpoints.
 * Populates req.user when a valid token is provided; rejects tampered tokens.
 */
export const optionalAuth = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return next();
  }
  return requireAuth(req, res, next);
};

export const authenticateToken = requireAuth;
