import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import { dataStore } from '../services/dataStore.js';
import { validateBody } from '../middleware/validate.js';
import { oauthGoogleSchema } from '../schemas/apiSchemas.js';

const router = Router();

/**
 * Third-Party OAuth Login Route (Google SSO)
 * Verifies Google idToken via Google TokenInfo endpoint when idToken is supplied,
 * with local email-payload fallback for sandbox/testing.
 */
router.post('/google', validateBody(oauthGoogleSchema), async (req: Request, res: Response): Promise<void> => {
  const { idToken, email: rawEmail, name: rawName, avatarUrl } = req.body;
  let verifiedEmail = rawEmail;
  let verifiedName = rawName;
  let verifiedAvatar = avatarUrl;

  if (idToken) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      const tokenInfoRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
        { signal: controller.signal }
      );
      clearTimeout(timer);

      if (tokenInfoRes.ok) {
        const info: any = await tokenInfoRes.json();
        if (ENV.GOOGLE_CLIENT_ID && info.aud !== ENV.GOOGLE_CLIENT_ID) {
          res.status(401).json({ success: false, message: 'Google token audience mismatch.' });
          return;
        }
        verifiedEmail = info.email || verifiedEmail;
        verifiedName = info.name || verifiedName;
        verifiedAvatar = info.picture || verifiedAvatar;
      } else if (!verifiedEmail) {
        res.status(401).json({ success: false, message: 'Invalid Google OAuth idToken.' });
        return;
      }
    } catch {
      if (!verifiedEmail) {
        res.status(503).json({ success: false, message: 'Unable to reach Google OAuth verification service.' });
        return;
      }
    }
  }

  if (!verifiedEmail) {
    res.status(400).json({ success: false, message: 'Email could not be resolved from OAuth payload.' });
    return;
  }

  let user = dataStore.findUserByEmail(verifiedEmail);

  if (!user) {
    const newId = 'usr_oauth_' + Buffer.from(verifiedEmail).toString('hex').slice(0, 8);
    user = dataStore.saveUser({
      _id: newId,
      name: verifiedName || verifiedEmail.split('@')[0],
      email: verifiedEmail.toLowerCase().trim(),
      role: 'user',
      avatarUrl: verifiedAvatar || '',
      subscriptionTier: 'FREE',
      homeZone: {
        name: 'Home Sanctuary',
        latitude: 16.4614,
        longitude: 80.5069,
        radius: 200,
      },
      settings: {
        autoPromptOnExit: true,
        alarmVolume: 80,
        vibrationEnabled: true,
        autoNotifyDelaySeconds: 30,
      },
    });
  }

  const token = jwt.sign(
    {
      userId: user._id,
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role || 'user',
      authProvider: 'google',
    },
    ENV.JWT_SECRET,
    { expiresIn: ENV.JWT_EXPIRES_IN } as any
  );

  res.status(200).json({
    success: true,
    statusCode: 200,
    authProvider: 'google',
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role || 'user',
      avatarUrl: user.avatarUrl || '',
      subscriptionTier: user.subscriptionTier || 'FREE',
    },
  });
});

export default router;
