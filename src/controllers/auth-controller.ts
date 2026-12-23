import type { Request, Response, NextFunction } from "express";
import type { AuthRequest } from "../middlewares/auth-middlewares";
import * as authServices from "../services/auth-service";

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { name, email, password } = req.body ?? {};
    const result = await authServices.registerUser(name, email, password);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { email, password } = req.body ?? {};
    const result = await authServices.loginUser(email, password);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const getMe = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const user = await authServices.getUserProfile(req.user!.id);
    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};

export const updateMe = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const user = await authServices.updateUser(
      req.user!.id,
      req.body ?? {},
    );
    res.status(200).json({ user });
  } catch (error) {
    next(error);
  }
};