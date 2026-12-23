import jwt from "jsonwebtoken";

export interface TokenPayload {
  id: string;
  email: string;
  name: string;
}

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters in .env");
  }
  return secret;
};

export const generateToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, getJwtSecret(), {
    algorithm: "HS256",
    expiresIn: "7d",
  });
};

export const verifyToken = (token: string): TokenPayload => {
  return jwt.verify(token, getJwtSecret(), {
    algorithms: ["HS256"],
  }) as TokenPayload;
};
