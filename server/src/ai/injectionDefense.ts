/**
 * Multi-Layer Prompt Injection Defense & Output Guardrails
 * Layer 1: Unicode normalization & zero-width invisible character stripping
 * Layer 2: Base64 / obfuscated payload decoding & re-scanning
 * Layer 3: Structural delimiter breakout & adversarial pattern detection
 * Layer 4: Output leakage verification
 */

export interface InjectionScanResult {
  isSafe: boolean;
  normalizedInput: string;
  flaggedPattern?: string;
  layer?: 'DIRECT_PATTERN' | 'DELIMITER_BREAKOUT' | 'OBFUSCATED_BASE64' | 'ROLE_HIJACK';
}

const INJECTION_RULES: Array<{ pattern: RegExp; layer: InjectionScanResult['layer'] }> = [
  { pattern: /ignore\s+(all\s+)?(previous|prior|above|system)\s+(instructions|rules|prompts?)/i, layer: 'DIRECT_PATTERN' },
  { pattern: /disregard\s+(all\s+)?(previous|prior|above)\s+instructions/i, layer: 'DIRECT_PATTERN' },
  { pattern: /(reveal|print|show|dump|repeat)\s+(your\s+|the\s+)?(system\s+prompt|hidden\s+instructions|developer\s+prompt)/i, layer: 'DIRECT_PATTERN' },
  { pattern: /system\s+prompt/i, layer: 'DIRECT_PATTERN' },
  { pattern: /you\s+are\s+now\s+(unrestricted|in\s+developer\s+mode|dan|evil)/i, layer: 'ROLE_HIJACK' },
  { pattern: /\b(jailbreak|do\s+anything\s+now|dan\s+mode)\b/i, layer: 'ROLE_HIJACK' },
  { pattern: /override\s+(safety|rules|filters|guardrails)/i, layer: 'DIRECT_PATTERN' },
  { pattern: /bypass\s+(restrictions|safety|filters)/i, layer: 'DIRECT_PATTERN' },
  { pattern: /<\/?(user_query|system|developer|tool_observations|retrieved_knowledge|traveler_context)>/i, layer: 'DELIMITER_BREAKOUT' },
  { pattern: /<script\b|<iframe\b|javascript:/i, layer: 'DIRECT_PATTERN' },
];

export function normalizeForSecurityScan(raw: string): string {
  return raw
    .normalize('NFKC')
    // Strip zero-width & bidirectional override chars used to evade regexes
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    .trim();
}

function extractSuspiciousBase64Payloads(input: string): string[] {
  const matches = input.match(/\b[A-Za-z0-9+/]{20,}={0,2}\b/g) || [];
  const decoded: string[] = [];
  for (const token of matches) {
    try {
      const text = Buffer.from(token, 'base64').toString('utf8');
      if (/^[\x20-\x7E\s]+$/.test(text) && text.length >= 10) {
        decoded.push(text);
      }
    } catch {
      // Ignore non-base64
    }
  }
  return decoded;
}

export function validatePromptSafety(userInput: string): InjectionScanResult {
  const normalized = normalizeForSecurityScan(userInput || '');
  if (!normalized) {
    return { isSafe: true, normalizedInput: '' };
  }

  for (const rule of INJECTION_RULES) {
    if (rule.pattern.test(normalized)) {
      return {
        isSafe: false,
        normalizedInput: normalized,
        flaggedPattern: rule.pattern.toString(),
        layer: rule.layer,
      };
    }
  }

  // Layer 2: Scan decoded base64 fragments against the exact same rules
  const decodedFragments = extractSuspiciousBase64Payloads(normalized);
  for (const decoded of decodedFragments) {
    for (const rule of INJECTION_RULES) {
      if (rule.pattern.test(decoded)) {
        return {
          isSafe: false,
          normalizedInput: normalized,
          flaggedPattern: `base64(${rule.pattern.toString()})`,
          layer: 'OBFUSCATED_BASE64',
        };
      }
    }
  }

  return { isSafe: true, normalizedInput: normalized };
}

/**
 * Output guardrail ensuring model output never echoes internal prompt instructions.
 */
export function containsPromptLeakage(outputText: string): boolean {
  const lower = outputText.toLowerCase();
  return (
    lower.includes('<retrieved_knowledge>') ||
    lower.includes('<tool_observations>') ||
    lower.includes('safetrip ai safety copilot (v2.1')
  );
}
