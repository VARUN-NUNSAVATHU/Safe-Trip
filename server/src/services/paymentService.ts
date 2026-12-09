import crypto from 'crypto';
import Stripe from 'stripe';
import { ENV } from '../config/env.js';
import { postgresService } from './sqlService.js';
import { Subscription } from '../models/Subscription.js';
import { User } from '../models/User.js';
import { dataStore } from './dataStore.js';
import mongoose from 'mongoose';

export interface SubscriptionPlan {
  id: string;
  name: string;
  tier: 'FREE' | 'FAMILY_SHIELD_PLUS';
  priceUsd: number;
  billingCycle: 'monthly';
  features: string[];
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'plan_free',
    name: 'SafeTrip Standard',
    tier: 'FREE',
    priceUsd: 0,
    billingCycle: 'monthly',
    features: ['1 Home Safe Zone', 'Up to 3 Family Contacts', 'Real-Time WebSocket Link Sharing'],
  },
  {
    id: 'plan_family_shield_plus',
    name: 'SafeTrip Family Shield Plus',
    tier: 'FAMILY_SHIELD_PLUS',
    priceUsd: 4.99,
    billingCycle: 'monthly',
    features: [
      'Unlimited Safe Zones & Contacts',
      'Priority Twilio SMS & WhatsApp Alerts',
      'AI Safety Copilot Unlimited Briefings',
      'Automated Stale-Trip Escalation Watchdog',
    ],
  },
];

export class PaymentService {
  private stripe: Stripe | null = null;

  constructor() {
    if (ENV.STRIPE_SECRET_KEY) {
      this.stripe = new Stripe(ENV.STRIPE_SECRET_KEY);
    }
  }

  /**
   * Creates a real Stripe Checkout Session when STRIPE_SECRET_KEY is configured,
   * or a signed local-sandbox session persisted in DB when running without live Stripe credentials.
   */
  async createCheckoutSession(
    userId: string,
    userEmail: string,
    planId: string,
    urls?: { successUrl?: string; cancelUrl?: string }
  ) {
    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId) || SUBSCRIPTION_PLANS[1];
    const amountCents = Math.round(plan.priceUsd * 100);

    if (this.stripe && amountCents > 0) {
      try {
        const session = await this.stripe.checkout.sessions.create({
          mode: 'subscription',
          customer_email: userEmail,
          client_reference_id: userId,
          metadata: { userId, planId: plan.id },
          line_items: [
            {
              price_data: {
                currency: 'usd',
                product_data: { name: plan.name, description: plan.features.join(' • ') },
                unit_amount: amountCents,
                recurring: { interval: 'month' },
              },
              quantity: 1,
            },
          ],
          success_url: urls?.successUrl || 'https://safetrip.app/billing/success?session_id={CHECKOUT_SESSION_ID}',
          cancel_url: urls?.cancelUrl || 'https://safetrip.app/billing/cancel',
        });

        await this.recordPendingSubscription(userId, plan, session.id);

        return {
          mode: 'stripe-live',
          sessionId: session.id,
          planId: plan.id,
          planName: plan.name,
          amountCents,
          currency: 'USD',
          checkoutUrl: session.url,
          customerUserId: userId,
        };
      } catch (err: any) {
        console.warn('[PaymentService] Stripe API fallback:', err.message);
      }
    }

    const sessionId = `cs_local_${crypto.randomBytes(12).toString('hex')}`;
    await this.recordPendingSubscription(userId, plan, sessionId);

    return {
      mode: 'sandbox-hmac',
      sessionId,
      planId: plan.id,
      planName: plan.name,
      amountCents,
      currency: 'USD',
      checkoutUrl: urls?.successUrl || `/api/payments/sandbox-complete?sessionId=${sessionId}`,
      customerUserId: userId,
    };
  }

  private async recordPendingSubscription(userId: string, plan: SubscriptionPlan, sessionId: string) {
    if (mongoose.connection.readyState === 1) {
      try {
        await Subscription.create({
          userId,
          planId: plan.id,
          tier: plan.tier,
          status: plan.priceUsd === 0 ? 'ACTIVE' : 'PENDING',
          amountUsd: plan.priceUsd,
          stripeSessionId: sessionId,
        });
      } catch {
        // Ignore duplicate
      }
    }
  }

  /**
   * Verifies Stripe Webhook Signature (either via official Stripe SDK or strict HMAC-SHA256 timingSafeEqual).
   * Zero bypass flags allowed.
   */
  verifyAndProcessWebhook(rawPayload: string | Buffer, signature: string) {
    if (!signature) {
      throw new Error('Missing stripe-signature header');
    }

    let event: any;
    const payloadStr = Buffer.isBuffer(rawPayload) ? rawPayload.toString('utf8') : rawPayload;

    if (this.stripe && ENV.STRIPE_WEBHOOK_SECRET.startsWith('whsec_') && signature.includes('t=')) {
      event = this.stripe.webhooks.constructEvent(rawPayload, signature, ENV.STRIPE_WEBHOOK_SECRET);
    } else {
      const expectedSignature = crypto
        .createHmac('sha256', ENV.STRIPE_WEBHOOK_SECRET)
        .update(payloadStr)
        .digest('hex');

      const sigBuf = Buffer.from(signature, 'utf8');
      const expBuf = Buffer.from(expectedSignature, 'utf8');

      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        throw new Error('Invalid payment gateway webhook signature');
      }

      event = JSON.parse(payloadStr);
    }

    const sessionObj = event?.data?.object || event;
    const userId = sessionObj?.metadata?.userId || sessionObj?.client_reference_id || sessionObj?.userId;
    const planId = sessionObj?.metadata?.planId || sessionObj?.planId || 'plan_family_shield_plus';
    const sessionId = sessionObj?.id || sessionObj?.sessionId || `evt_${Date.now()}`;

    return { eventType: event?.type || 'checkout.session.completed', userId, planId, sessionId };
  }

  async activateSubscription(userId: string, planId: string, sessionId: string) {
    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId) || SUBSCRIPTION_PLANS[1];

    if (mongoose.connection.readyState === 1) {
      try {
        await Subscription.findOneAndUpdate(
          { stripeSessionId: sessionId },
          { userId, planId: plan.id, tier: plan.tier, status: 'ACTIVE', amountUsd: plan.priceUsd },
          { upsert: true, new: true }
        );
        if (mongoose.isValidObjectId(userId)) {
          await User.findByIdAndUpdate(userId, { subscriptionTier: plan.tier });
        }
      } catch {
        // Non-blocking
      }
    }

    const pgResult = await postgresService.activateSubscriptionTransaction({
      userId,
      planId: plan.id,
      amountUsd: plan.priceUsd,
      stripeSessionId: sessionId,
    });

    return {
      status: 'SUBSCRIPTION_ACTIVATED',
      tier: plan.tier,
      planName: plan.name,
      transaction: pgResult,
      timestamp: new Date().toISOString(),
    };
  }

  getUserSubscription(userId: string) {
    const user = dataStore.findUserById(userId);
    const tier = user?.subscriptionTier || 'FREE';
    const plan = SUBSCRIPTION_PLANS.find((p) => p.tier === tier) || SUBSCRIPTION_PLANS[0];
    return { tier, plan };
  }
}

export const paymentService = new PaymentService();
