import type { Response } from "express";

export const sendResponse = (res: Response, status: number, message: string, data?: any, error?: any) => {
  return res.status(status).json({ message, data, error });
};
