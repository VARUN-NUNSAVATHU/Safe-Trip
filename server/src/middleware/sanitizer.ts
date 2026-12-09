import { Request, Response, NextFunction } from 'express';

const BLOCKED_PROTOTYPE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const SQL_INJECTION_PATTERNS = [
  /(\bunion\b\s+\bselect\b)/i,
  /(\bdrop\b\s+\btable\b)/i,
  /(--|;)\s*(\bdrop\b|\bdelete\b|\balter\b|\binsert\b|\bupdate\b)/i,
  /('\s*or\s+'?1'?\s*=\s*'?1)/i,
];

/**
 * Checks whether a string contains common SQL/command injection signatures.
 */
export function detectSqlInjectionPattern(input: string): boolean {
  return SQL_INJECTION_PATTERNS.some((pattern) => pattern.test(input));
}

/**
 * Recursively sanitizes inputs against:
 * - XSS (<script>, <iframe>, javascript:, inline event handlers, angle brackets)
 * - NoSQL Operator Injection ($gt, $where, $ne, etc.)
 * - Prototype Pollution (__proto__, constructor, prototype)
 */
export function sanitizeValue(value: any): any {
  if (typeof value === 'string') {
    const cleaned = value
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
      .replace(/javascript\s*:/gi, '')
      .replace(/on\w+\s*=\s*(['"]).*?\1/gi, '')
      .replace(/[<>]/g, '');

    return cleaned.trim();
  }

  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }

  if (value !== null && typeof value === 'object') {
    const cleanObj: Record<string, any> = {};
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || BLOCKED_PROTOTYPE_KEYS.has(key)) {
        continue;
      }
      cleanObj[key] = sanitizeValue(value[key]);
    }
    return cleanObj;
  }

  return value;
}

/**
 * Input Sanitization Middleware
 * Sanitizes req.body, req.query, and req.params and rejects blatant SQLi query probes.
 */
export const sanitizeInput = (req: Request, res: Response, next: NextFunction): void => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    const sanitizedQuery = sanitizeValue(req.query);
    for (const val of Object.values(sanitizedQuery)) {
      if (typeof val === 'string' && detectSqlInjectionPattern(val)) {
        res.status(400).json({
          success: false,
          statusCode: 400,
          error: 'Security Validation Failed',
          message: 'Potentially malicious query parameter rejected.',
        });
        return;
      }
    }
    Object.assign(req.query, sanitizedQuery);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params);
  }
  next();
};
