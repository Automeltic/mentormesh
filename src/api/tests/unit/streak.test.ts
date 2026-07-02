import { StreakService } from '../../src/services/streak';

describe('StreakService', () => {
  let streakService: StreakService;

  beforeEach(() => {
    streakService = new StreakService();
  });

  describe('getStreakMilestones', () => {
    it('should return correct milestones', async () => {
      const milestones = await streakService.getStreakMilestones();

      expect(milestones).toHaveLength(6);
      expect(milestones[0]).toEqual({ streak: 3, badge: '🔥', description: '3-Day Streak - Getting Started' });
      expect(milestones[1]).toEqual({ streak: 7, badge: '⭐', description: '7-Day Streak - Consistent' });
      expect(milestones[2]).toEqual({ streak: 14, badge: '🌟', description: '14-Day Streak - Dedicated' });
      expect(milestones[3]).toEqual({ streak: 30, badge: '💫', description: '30-Day Streak - Expert' });
      expect(milestones[4]).toEqual({ streak: 60, badge: '✨', description: '60-Day Streak - Master' });
      expect(milestones[5]).toEqual({ streak: 100, badge: '🌈', description: '100-Day Streak - Legend' });
    });
  });
});
