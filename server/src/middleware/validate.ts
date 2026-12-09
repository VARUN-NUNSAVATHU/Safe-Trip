import { Request, Response, NextFunction } from 'express';
import { ZodTypeAny, ZodError } from 'zod';

type ValidationTarget = 'body' | 'query' | 'params';

function formatZodIssues(err: ZodError) {
  return err.issues.map((issue) => ({
    field: issue.path.join('.') || 'root',
    message: issue.message,
    code: issue.code,
  }));
}

export function validateRequest<T extends ZodTypeAny>(schema: T, target: ValidationTarget = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const details = formatZodIssues(result.error);
      res.status(400).json({
        success: false,
        statusCode: 400,
        error: 'Validation Error',
        message: details[0]?.message || `Invalid request ${target}`,
        details,
      });
      return;
    }

    (req as any)[target] = result.data;
    next();
  };
}

export const validateBody = <T extends ZodTypeAny>(schema: T) => validateRequest(schema, 'body');
export const validateQuery = <T extends ZodTypeAny>(schema: T) => validateRequest(schema, 'query');
export const validateParams = <T extends ZodTypeAny>(schema: T) => validateRequest(schema, 'params');
