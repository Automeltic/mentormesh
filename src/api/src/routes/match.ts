import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { matchingService } from '../services/matching';
import { authMiddleware } from '../middleware/auth';

const router = Router();

const validate = (req: Request, res: Response, next: Function) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

router.post('/request', authMiddleware,
  body('preferredSkills').isArray({ min: 1 }),
  body('preferredSkills.*').isString(),
  body('timeRange.start').isISO8601(),
  body('timeRange.end').isISO8601(),
  validate,
  async (req: Request, res: Response) => {
    try {
      const { preferredSkills, timeRange } = req.body;
      const menteeId = req.body.user.userId;

      const matches = await matchingService.findMatches({
        menteeId,
        preferredSkills,
        timeRange
      });

      res.json({
        success: true,
        data: { matches }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

router.post('/availability', authMiddleware,
  body('startTime').isISO8601(),
  body('endTime').isISO8601(),
  body('recurring').optional().isBoolean(),
  body('dayOfWeek').optional().isInt({ min: 0, max: 6 }),
  validate,
  async (req: Request, res: Response) => {
    try {
      const { startTime, endTime, recurring, dayOfWeek } = req.body;
      const userId = req.body.user.userId;

      const slot = await matchingService.addAvailability(
        userId,
        startTime,
        endTime,
        recurring || false,
        dayOfWeek
      );

      res.status(201).json({
        success: true,
        data: { availability: slot }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

router.get('/availability', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.body.user.userId;
    const availability = await matchingService.getUserAvailability(userId);

    res.json({
      success: true,
      data: { availability }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/availability/:slotId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.body.user.userId;
    await matchingService.removeAvailability(userId, req.params.slotId);

    res.json({
      success: true,
      message: 'Availability slot removed'
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
