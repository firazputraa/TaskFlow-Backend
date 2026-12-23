import type { Request, Response, NextFunction } from "express";
import { verifyToken, type TokenPayload } from "../utils/jwt";
import { UnauthorizedError } from "../utils/errors";

export interface AuthRequest extends Request {
  user?: TokenPayload;
}

export const authenticate = (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): void => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      next(new UnauthorizedError("Access denied: Token not provided"));
      return;
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      next(new UnauthorizedError("Access denied: Token not provided"));
      return;
    }

    req.user = verifyToken(token);
    next();
  } catch (error) {
    next(new UnauthorizedError("Invalid or expired token"));
  }
};
