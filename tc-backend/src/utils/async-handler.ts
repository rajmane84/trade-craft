import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

const asyncHandler =
  (fn: any) => async (req: Request, res: Response, next: NextFunction) => {
    try {
      fn(req, res, next);
    } catch (err: any) {
      console.error("Error handled by async handler", err);

      if (err instanceof ZodError) {
        // @ts-ignore
      const message = err.errors.map((e) => e.message).join(", ");
      return res.status(400).json({ success: false, message, error: "ValidationError" });
    }

      res.status(err.code || 500).json({
        success: false,
        message: err.message,
      });
    }
  };

export { asyncHandler };