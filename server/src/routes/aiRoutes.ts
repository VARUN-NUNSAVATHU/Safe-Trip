import { Router, Request, Response } from 'express';
import { aiSafetyAgent, SAFETY_TOOLS, getAiUsageSummary } from '../services/aiService.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { optionalAuth, AuthRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { safetyAdviceSchema } from '../schemas/apiSchemas.js';
import { runSafetyEvalSuite } from '../evals/evalRunner.js';

const router = Router();

router.use(aiRateLimiter);

/**
 * @route   POST /api/ai/safety-advice
 * @desc    Generate structured travel risk analysis & safety plan via multi-step agent
 * @access  Public / Authenticated
 */
router.post('/safety-advice', optionalAuth, validateBody(safetyAdviceSchema), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const safetyPlan = await aiSafetyAgent.generateSafetyPlan({
      userId: req.user?.userId,
      ...req.body,
    });

    res.status(200).json({
      success: true,
      statusCode: 200,
      data: safetyPlan,
    });
  } catch (error: any) {
    const isInjection = error.message?.includes('Security Exception');
    const statusCode = isInjection ? 400 : 500;
    res.status(statusCode).json({
      success: false,
      statusCode,
      error: isInjection ? 'Prompt Injection Detected' : 'AI Processing Error',
      message: error.message || 'Failed to synthesize safety plan.',
    });
  }
});

/**
 * @route   GET /api/ai/stream-briefing
 * @desc    Stream real-time token-by-token travel safety advisory via Server-Sent Events (SSE)
 * @access  Public
 */
router.get('/stream-briefing', async (req: Request, res: Response): Promise<void> => {
  const destName = String(req.query.destination || 'Campus Destination').slice(0, 100);
  const distance = Math.max(0.1, Number(req.query.distanceKm) || 6.2);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  try {
    for await (const token of aiSafetyAgent.streamSafetyBriefing(destName, distance)) {
      res.write(`data: ${JSON.stringify({ token })}\n\n`);
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch {
    res.write(`data: ${JSON.stringify({ error: 'Stream interrupted' })}\n\n`);
    res.end();
  }
});

/**
 * @route   GET /api/ai/tools
 * @desc    Inspect registered function calling schemas & definitions
 * @access  Public
 */
router.get('/tools', (_req: Request, res: Response): void => {
  const toolList = Object.values(SAFETY_TOOLS).map((t) => ({
    name: t.name,
    description: t.description,
    parameters: t.parameters,
  }));

  res.status(200).json({
    success: true,
    count: toolList.length,
    tools: toolList,
  });
});

/**
 * @route   GET /api/ai/usage
 * @desc    Inspect token consumption, cost monitoring, and blocked injection telemetry
 * @access  Public / Authenticated
 */
router.get('/usage', optionalAuth, (req: AuthRequest, res: Response): void => {
  const summary = getAiUsageSummary(req.query.scope === 'me' ? req.user?.userId : undefined);
  res.status(200).json({
    success: true,
    data: summary,
  });
});

/**
 * @route   POST /api/ai/eval
 * @desc    Run automated 12-case LLM evaluation suite measuring risk calibration, RAG grounding, tools & injection refusal
 * @access  Public
 */
router.post('/eval', async (_req: Request, res: Response): Promise<void> => {
  const report = await runSafetyEvalSuite();
  res.status(200).json({
    success: true,
    ...report,
  });
});

export default router;
