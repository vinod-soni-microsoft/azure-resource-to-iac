import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import logger from './logger.js';

const tenantId = process.env.AZURE_TENANT_ID;
const allowedAudience = process.env.ALLOWED_AUDIENCE;

if (!tenantId || !allowedAudience) {
  throw new Error('AZURE_TENANT_ID and ALLOWED_AUDIENCE must be configured');
}

const client = jwksClient({
  jwksUri: `https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`,
  cache: true,
  cacheMaxAge: 86400000 // 24 hours
});

function getKey(header: jwt.JwtHeader, callback: jwt.SigningKeyCallback) {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) {
      callback(err);
      return;
    }
    const signingKey = key?.getPublicKey();
    callback(null, signingKey);
  });
}

export interface AuthRequest extends Request {
  user?: {
    oid: string;
    tid: string;
    name?: string;
    preferred_username?: string;
  };
  token?: string;
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'No token provided' });
    return;
  }

  const token = authHeader.substring(7);
  req.token = token;

  // In development, accept Azure Management API tokens
  const audiences = [
    allowedAudience,
    'https://management.azure.com',
    'https://management.core.windows.net'
  ];

  jwt.verify(
    token,
    getKey,
    {
      audience: audiences,
      issuer: [
        `https://login.microsoftonline.com/${tenantId}/v2.0`,
        `https://sts.windows.net/${tenantId}/`
      ],
      algorithms: ['RS256']
    },
    (err, decoded) => {
      if (err) {
        logger.error({ err }, 'Token validation failed');
        res.status(403).json({ error: 'Invalid token' });
        return;
      }

      req.user = decoded as AuthRequest['user'];
      next();
    }
  );
}

export function optionalAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  authMiddleware(req, res, next);
}
