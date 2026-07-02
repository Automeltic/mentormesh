import { Router, Request, Response } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { authService } from '../services/auth';
import { authMiddleware } from '../middleware/auth';

const router = Router();

const validate = (req: Request, res: Response, next: Function) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

router.post('/register',
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('name').trim().isLength({ min: 1 }),
  validate,
  async (req: Request, res: Response) => {
    try {
      const { email, password, name } = req.body;

      const existingUser = await authService.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ success: false, error: 'Email already registered' });
      }

      const user = await authService.createUser(email, password, name);
      const token = authService.generateToken({
        userId: user.userId,
        email: user.profile.email,
        name: user.profile.name
      });

      res.status(201).json({
        success: true,
        data: {
          user: {
            userId: user.userId,
            name: user.profile.name,
            email: user.profile.email
          },
          token
        }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

router.post('/login',
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 1 }),
  validate,
  async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      const user = await authService.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ success: false, error: 'Invalid credentials' });
      }

      const isValid = await authService.comparePassword(password, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ success: false, error: 'Invalid credentials' });
      }

      const token = authService.generateToken({
        userId: user.userId,
        email: user.profile?.email || user.email,
        name: user.profile?.name || user.name
      });

      res.json({
        success: true,
        data: {
          user: {
            userId: user.userId,
            name: user.profile?.name || user.name,
            email: user.profile?.email || user.email
          },
          token
        }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

router.get('/me', authMiddleware, async (req: Request, res: Response) => {
  try {
    const user = await authService.getUserById(req.body.user.userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({
      success: true,
      data: {
        userId: user.userId,
        name: user.profile?.name,
        email: user.profile?.email,
        bio: user.profile?.bio,
        careerAspirations: user.profile?.careerAspirations,
        skills: user.skills || [],
        createdAt: user.createdAt
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.put('/me', authMiddleware,
  body('name').optional().trim().isLength({ min: 1 }),
  body('bio').optional().trim(),
  body('careerAspirations').optional().trim(),
  validate,
  async (req: Request, res: Response) => {
    try {
      const updates: any = {};
      if (req.body.name) updates.name = req.body.name;
      if (req.body.bio !== undefined) updates.bio = req.body.bio;
      if (req.body.careerAspirations !== undefined) updates.careerAspirations = req.body.careerAspirations;

      const user = await authService.updateUser(req.body.user.userId, updates);
      if (!user) {
        return res.status(404).json({ success: false, error: 'User not found' });
      }

      res.json({
        success: true,
        data: {
          userId: user.userId,
          name: user.profile?.name,
          email: user.profile?.email,
          bio: user.profile?.bio,
          careerAspirations: user.profile?.careerAspirations,
          skills: user.skills || []
        }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

router.post('/me/skills', authMiddleware,
  body('skillName').trim().isLength({ min: 1 }),
  body('level').isIn(['beginner', 'intermediate', 'expert']),
  validate,
  async (req: Request, res: Response) => {
    try {
      const { skillName, level } = req.body;
      const { v4: uuidv4 } = require('uuid');
      const skillId = uuidv4();

      await authService.addSkillToUser(req.body.user.userId, skillId, skillName, level);

      const user = await authService.getUserById(req.body.user.userId);

      res.json({
        success: true,
        data: { skills: user.skills || [] }
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

router.delete('/me/skills/:skillId', authMiddleware, async (req: Request, res: Response) => {
  try {
    await authService.removeSkillFromUser(req.body.user.userId, req.params.skillId);
    const user = await authService.getUserById(req.body.user.userId);

    res.json({
      success: true,
      data: { skills: user.skills || [] }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
