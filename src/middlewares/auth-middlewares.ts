import {Request, Response, NextFunction} from 'express';
import { verifyToken, TokenPayload } from '../utils/jwt';
import { UnauthorizedError } from '../utils/errors';

export interface AuthRequest extends Request{
  user?: TokenPayload;
}

export const authenticate = (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): void => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer')){
      throw new UnauthorizedError('Access denied: Token not provided');
    }
    const token = authHeader.split('')[1];
    req.user = verifyToken(token);
  } catch (error) {
    next(new UnauthorizedError('Invalid or expired token'))
  }
}