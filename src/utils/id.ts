import { randomInt } from "node:crypto";

export const generateTaskFlowId = (): string => {
  const randomDigits = randomInt(1_000_000_000, 10_000_000_000);
  return `idTaskFlow-${randomDigits}`;
};
