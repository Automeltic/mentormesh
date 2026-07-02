import { Router, Request, Response } from 'express';
import { authMiddleware, optionalAuth } from '../middleware/auth';
import { sessionService } from '../services/session';
import { matchingService } from '../services/matching';
import { streakService } from '../services/streak';

const router = Router();

router.get('/sessions/upcoming', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.body.user.userId;
    const sessions = await sessionService.getUserSessions(userId, 'scheduled');

    res.json({
      success: true,
      data: { sessions: sessions.slice(0, 10) }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/sessions/past', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.body.user.userId;
    const sessions = await sessionService.getUserSessions(userId, 'completed');

    res.json({
      success: true,
      data: { sessions: sessions.slice(0, 20) }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/stats', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.body.user.userId;

    const streak = await streakService.getStreak(userId);
    const scheduledSessions = await sessionService.getUserSessions(userId, 'scheduled');
    const completedSessions = await sessionService.getUserSessions(userId, 'completed');

    res.json({
      success: true,
      data: {
        totalSessions: streak.totalSessions,
        currentStreak: streak.currentStreak,
        longestStreak: streak.longestStreak,
        upcomingSessions: scheduledSessions.length,
        completedSessions: completedSessions.length
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
