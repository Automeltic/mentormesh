import { Router, Request, Response } from 'express';
import { body, param, validationResult } from 'express-validator';
import { sessionService } from '../services/session';
import { authMiddleware } from '../middleware/auth';

const router = Router();

const validate = (req: Request, res: Response, next: Function) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

router.get('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.body.user.userId;
    const status = req.query.status as any;

    const sessions = await sessionService.getUserSessions(userId, status);

    res.json({
      success: true,
      data: { sessions }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/:sessionId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const session = await sessionService.getSession(req.params.sessionId);

    if (!session) {
      return res.status(404).json({ success: false, error: 'Session not found' });
    }

    const isParticipant = session.meta.mentorId === req.body.user.userId ||
                          session.meta.menteeId === req.body.user.userId;

    if (!isParticipant) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    res.json({
      success: true,
      data: { session }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/book', authMiddleware,
  body('mentorId').isString(),
  body('slotId').isString(),
  validate,
  async (req: Request, res: Response) => {
    try {
      const { mentorId, slotId } = req.body;
      const menteeId = req.body.user.userId;

      if (mentorId === menteeId) {
        return res.status(400).json({ success: false, error: 'Cannot book session with yourself' });
      }

      const session = await sessionService.createSession(mentorId, menteeId, slotId);

      res.status(201).json({
        success: true,
        data: { session }
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }
);

router.patch('/:sessionId', authMiddleware,
  body('status').optional().isIn(['active', 'completed', 'canceled']),
  body('action').optional().isIn(['reschedule', 'cancel', 'join', 'end']),
  body('newSlotId').optional().isString(),
  validate,
  async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      const { status, action, newSlotId } = req.body;
      const userId = req.body.user.userId;

      const session = await sessionService.getSession(sessionId);
      if (!session) {
        return res.status(404).json({ success: false, error: 'Session not found' });
      }

      const isParticipant = session.meta.mentorId === userId || session.meta.menteeId === userId;
      if (!isParticipant) {
        return res.status(403).json({ success: false, error: 'Access denied' });
      }

      let updatedSession;

      if (action === 'reschedule' && newSlotId) {
        updatedSession = await sessionService.rescheduleSession(sessionId, newSlotId);
      } else if (action === 'cancel') {
        updatedSession = await sessionService.cancelSession(sessionId);
      } else if (action === 'join') {
        updatedSession = await sessionService.joinSession(sessionId, userId);
      } else if (action === 'end') {
        updatedSession = await sessionService.endSession(sessionId);
      } else if (status) {
        updatedSession = await sessionService.updateSessionStatus(sessionId, status);
      }

      if (updatedSession) {
        res.json({ success: true, data: { session: updatedSession } });
      } else {
        res.status(400).json({ success: false, error: 'Invalid action or status' });
      }
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }
);

router.post('/:sessionId/feedback', authMiddleware,
  body('rating').isInt({ min: 1, max: 5 }),
  body('comment').optional().isString(),
  validate,
  async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      const { rating, comment } = req.body;
      const userId = req.body.user.userId;

      const session = await sessionService.getSession(sessionId);
      if (!session) {
        return res.status(404).json({ success: false, error: 'Session not found' });
      }

      const isParticipant = session.meta.mentorId === userId || session.meta.menteeId === userId;
      if (!isParticipant) {
        return res.status(403).json({ success: false, error: 'Access denied' });
      }

      const feedback = await sessionService.submitFeedback(sessionId, userId, rating, comment || '');

      res.status(201).json({
        success: true,
        data: { feedback }
      });
    } catch (error: any) {
      res.status(400).json({ success: false, error: error.message });
    }
  }
);

router.get('/:sessionId/feedback', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;

    const session = await sessionService.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Session not found' });
    }

    const feedbacks = await sessionService.getSessionFeedback(sessionId);

    res.json({
      success: true,
      data: { feedbacks }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/:sessionId/nudges', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;

    const session = await sessionService.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Session not found' });
    }

    const nudges = await sessionService.getSessionNudges(sessionId);

    res.json({
      success: true,
      data: { nudges }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
