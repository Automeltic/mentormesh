import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth';
import { streakService } from '../services/streak';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;

    const leaderboard = await streakService.getLeaderboard(limit);

    res.json({
      success: true,
      data: { leaderboard }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
