import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { paymentService, SUBSCRIPTION_PLANS } from '../services/paymentService.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createCheckoutSchema } from '../schemas/apiSchemas.js';
import { ENV } from '../config/env.js';

const router = Router();

/**
 * @route   GET /api/payments/plans
 * @desc    Get available subscription tiers & pricing
 * @access  Public
 */
router.get('/plans', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    plans: SUBSCRIPTION_PLANS,
  });
});

/**
 * @route   GET /api/payments/subscription
 * @desc    Get current user's active subscription tier
 * @access  Private
 */
router.get('/subscription', requireAuth, (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const current = paymentService.getUserSubscription(userId);
  res.status(200).json({
    success: true,
    ...current,
  });
});

/**
 * @route   POST /api/payments/checkout
 * @desc    Create checkout session for Family Shield Plus subscription
 * @access  Private
 */
router.post('/checkout', requireAuth, validateBody(createCheckoutSchema), async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const email = req.user!.email;
    const { planId, successUrl, cancelUrl } = req.body;

    const session = await paymentService.createCheckoutSession(userId, email, planId, {
      successUrl,
      cancelUrl,
    });

    res.status(200).json({
      success: true,
      session,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @route   POST /api/payments/activate-sandbox
 * @desc    Simulates an authenticated client completing sandbox checkout when Stripe live keys are absent
 * @access  Private
 */
router.post('/activate-sandbox', requireAuth, async (req: AuthRequest, res: Response) => {
  if (ENV.STRIPE_SECRET_KEY) {
    res.status(403).json({
      success: false,
      message: 'Sandbox activation is disabled when live Stripe keys are configured.',
    });
    return;
  }

  const userId = req.user!.userId;
  const { planId = 'plan_family_shield_plus', sessionId = `cs_sandbox_${Date.now()}` } = req.body || {};

  // Generate an internal signed webhook event and pass it through the exact same verifier
  const payload = JSON.stringify({
    type: 'checkout.session.completed',
    data: { object: { id: sessionId, metadata: { userId, planId } } },
  });
  const sig = crypto.createHmac('sha256', ENV.STRIPE_WEBHOOK_SECRET).update(payload).digest('hex');

  const verified = paymentService.verifyAndProcessWebhook(payload, sig);
  const activation = await paymentService.activateSubscription(verified.userId, verified.planId, verified.sessionId);

  res.status(200).json({
    success: true,
    ...activation,
  });
});

/**
 * @route   POST /api/payments/webhook
 * @desc    Handle Stripe/Payment gateway webhook notifications with strict HMAC/Stripe signature check
 * @access  Public (Signature-Verified)
 */
router.post('/webhook', async (req: Request, res: Response) => {
  const signature = req.headers['stripe-signature'] as string;
  const rawBody = (req as any).rawBody || JSON.stringify(req.body);

  try {
    const verified = paymentService.verifyAndProcessWebhook(rawBody, signature);
    let activation = null;
    if (verified.userId) {
      activation = await paymentService.activateSubscription(
        verified.userId,
        verified.planId,
        verified.sessionId
      );
    }
    res.status(200).json({ received: true, eventType: verified.eventType, result: activation });
  } catch (err: any) {
    res.status(400).json({
      success: false,
      error: 'Webhook verification failed',
      message: err.message,
    });
  }
});

export default router;
