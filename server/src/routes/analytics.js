import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { DailyTraffic } from '../models/DailyTraffic.js';
import { todayUtcKey } from '../services/sendGuards.js';
import { parseUserAgent } from '../utils/userAgent.js';

const router = Router();

const pageviewSchema = z
  .object({
    isNewDailyVisitor: z.boolean().optional().default(false),
  })
  .optional();

router.post('/pageview', validate({ body: pageviewSchema }), async (req, res, next) => {
  try {
    const today = todayUtcKey();
    const { deviceType, os, browser } = parseUserAgent(
      req.headers?.['user-agent'] || ''
    );
    const inc = {
      pageViews: 1,
      [`deviceCounts.${deviceType}`]: 1,
      [`osCounts.${os}`]: 1,
      [`browserCounts.${browser}`]: 1,
    };
    if (req.body?.isNewDailyVisitor) {
      inc.uniqueVisitors = 1;
    }

    await DailyTraffic.findOneAndUpdate(
      { date: today },
      { $inc: inc },
      { upsert: true }
    );

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
