import bcrypt from "bcrypt";
import { prisma } from "../lib/prisma";
import { generateToken } from "../utils/jwt";
import {
  BadRequestError,
  UnauthorizedError,
  ConflictError,
  NotFoundError,
} from "../utils/errors";
import { generateTaskFlowId } from "../utils/id";

export const registerUser = async (
  name: string,
  email: string,
  password: string,
) => {
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email == "string" ? email.trim() : "";
  if (!cleanName || !cleanEmail || !password) {
    throw new BadRequestError("name, email, and password are required");
  }
  if (password.length < 6) {
    throw new BadRequestError("password must be at least 6 character");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });
  if (existingUser) {
    throw new ConflictError("Email is already registered");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      id: generateTaskFlowId(),
      name,
      email,
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
      currentStreak: true,
      longestStreak: true,
      defaultFocusMins: true,
    },
  });

  const token = generateToken({
    id: user.id,
    email: user.email,
    name: user.name,
  });
  return { user, token };
};

export const loginUser = async (email: string, password: string) => {
  const cleanEmail = typeof email === "string" ? email.trim() : "";
  if (
    typeof password !== "string" ||
    password.length < 6 ||
    password.length > 72
  ) {
    throw new BadRequestError(
      "Password must be a string between 6 and 72 characters",
    );
  }

  const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (!user) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const token = generateToken({
    id: user.id,
    email: user.email,
    name: user.name,
  });
  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      currentStreak: user.currentStreak,
      longestStreak: user.longestStreak,
      defaultFocusMin: user.defaultFocusMins,
    },
  };
};

export const updateUser = async (
  userId: string,
  data: {
    name?: string;
    defaultFocusMins?: number;
  },
) => {
  const updateData: { name?: string; defaultFocusMins?: number } = {};
  if (data.name !== undefined) {
    const cleanName = typeof data.name === "string" ? data.name.trim() : "";
    if (!cleanName) {
      throw new BadRequestError("Name cannot be empty");
    }
    updateData.name = cleanName;
  }
  if (data.defaultFocusMins !== undefined) {
    const mins = Number(data.defaultFocusMins);
    if (!Number.isInteger(mins) || mins < 1 || mins > 100) {
      throw new BadRequestError(
        "defaultFocusMins must be an integer between 1 and 100",
      );
    }
    updateData.defaultFocusMins = mins;
  }
  return prisma.user.update({
    where: {
      id: userId,
    },
    data: updateData,
    select: {
      id: true,
      email: true,
      name: true,
      currentStreak: true,
      longestStreak: true,
      lastFocusDate: true,
      defaultFocusMins: true,
    },
  });
};

export const getUserProfile = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      currentStreak: true,
      longestStreak: true,
      lastFocusDate: true,
      defaultFocusMins: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new NotFoundError("User not found");
  }

  return user;
};
