import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth';
import { streakService } from '../services/streak';

const router = Router();

router.get('/me', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.body.user.userId;

    const streak = await streakService.getStreak(userId);
    const badges = await streakService.getUserBadges(userId);

    res.json({
      success: true,
      data: {
        streak: {
          currentStreak: streak.currentStreak,
          longestStreak: streak.longestStreak,
          lastSessionDate: streak.lastSessionDate,
          totalSessions: streak.totalSessions
        },
        badges
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/milestones', async (req: Request, res: Response) => {
  try {
    const milestones = await streakService.getStreakMilestones();
    res.json({
      success: true,
      data: { milestones }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
