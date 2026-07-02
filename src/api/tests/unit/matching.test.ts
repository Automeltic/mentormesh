import { MatchingService } from '../../src/services/matching';

describe('MatchingService', () => {
  let matchingService: MatchingService;

  beforeEach(() => {
    matchingService = new MatchingService();
  });

  describe('calculateSkillOverlap', () => {
    it('should return 0 for empty skill arrays', () => {
      expect(matchingService.calculateSkillOverlap([], [])).toBe(0);
    });

    it('should return 0 when no skills match', () => {
      const userSkills = ['React', 'TypeScript'];
      const mentorSkills = [{ skillName: 'Python', level: 'expert' }];
      expect(matchingService.calculateSkillOverlap(userSkills, mentorSkills)).toBe(0);
    });

    it('should return 1 when all skills match', () => {
      const userSkills = ['React', 'TypeScript'];
      const mentorSkills = [
        { skillName: 'React', level: 'expert' },
        { skillName: 'TypeScript', level: 'intermediate' }
      ];
      expect(matchingService.calculateSkillOverlap(userSkills, mentorSkills)).toBe(1);
    });

    it('should return correct overlap for partial match', () => {
      const userSkills = ['React', 'TypeScript', 'Node.js'];
      const mentorSkills = [
        { skillName: 'React', level: 'expert' },
        { skillName: 'Python', level: 'beginner' }
      ];
      const result = matchingService.calculateSkillOverlap(userSkills, mentorSkills);
      expect(result).toBeGreaterThan(0);
      expect(result).toBeLessThan(1);
    });

    it('should be case insensitive', () => {
      const userSkills = ['REACT', 'typescript'];
      const mentorSkills = [{ skillName: 'react', level: 'expert' }];
      expect(matchingService.calculateSkillOverlap(userSkills, mentorSkills)).toBe(1);
    });
  });

  describe('calculateLevelBonus', () => {
    it('should return 0.2 for mentor level >= requested level', () => {
      expect(matchingService.calculateLevelBonus('expert', 'intermediate')).toBe(0.2);
      expect(matchingService.calculateLevelBonus('expert', 'expert')).toBe(0.2);
      expect(matchingService.calculateLevelBonus('intermediate', 'beginner')).toBe(0.2);
    });

    it('should return 0 for mentor level < requested level', () => {
      expect(matchingService.calculateLevelBonus('beginner', 'intermediate')).toBe(0);
      expect(matchingService.calculateLevelBonus('beginner', 'expert')).toBe(0);
    });
  });
});
