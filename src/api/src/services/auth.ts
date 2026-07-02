import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { db } from './database';
import { AuthPayload, User } from '../types';
import { v4 as uuidv4 } from 'uuid';

const JWT_SECRET = process.env.JWT_SECRET || 'development-secret-key';
const JWT_EXPIRES_IN = '7d';
const SALT_ROUNDS = 10;

export class AuthService {
  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
  }

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  generateToken(payload: AuthPayload): string {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  }

  verifyToken(token: string): AuthPayload | null {
    try {
      return jwt.verify(token, JWT_SECRET) as AuthPayload;
    } catch {
      return null;
    }
  }

  async createUser(email: string, password: string, name: string): Promise<User> {
    const userId = uuidv4();
    const now = new Date().toISOString();
    const hashedPassword = await this.hashPassword(password);

    const user: User = {
      pk: `user#${userId}`,
      sk: 'profile',
      type: 'user',
      userId,
      profile: {
        name,
        email,
        bio: '',
        careerAspirations: ''
      },
      skills: [],
      createdAt: now,
      updatedAt: now
    };

    await db.putItem({
      ...user,
      passwordHash: hashedPassword
    });

    return user;
  }

  async authenticateUser(email: string, password: string): Promise<User | null> {
    const users = await db.scan(
      'email = :email',
      { ':email': email }
    );

    const user = users[0] as any;
    if (!user) return null;

    const isValid = await this.comparePassword(password, user.passwordHash);
    if (!isValid) return null;

    const { passwordHash, ...userData } = user;
    return userData as User;
  }

  async getUserById(userId: string): Promise<User | null> {
    const user = await db.getItem(`user#${userId}`, 'profile');
    return user || null;
  }

  async getUserByEmail(email: string): Promise<any | null> {
    const users = await db.scan(
      'email = :email',
      { ':email': email }
    );
    return users[0] || null;
  }

  async updateUser(userId: string, updates: Partial<User['profile']>): Promise<User | null> {
    const user = await this.getUserById(userId);
    if (!user) return null;

    const updatedUser = await db.updateItem(
      `user#${userId}`,
      'profile',
      {
        ...updates,
        updatedAt: new Date().toISOString()
      }
    );

    return { ...user, ...updatedUser } as User;
  }

  async addSkillToUser(userId: string, skillId: string, skillName: string, level: 'beginner' | 'intermediate' | 'expert'): Promise<void> {
    const skill = {
      skillId,
      skillName,
      level
    };

    const user = await this.getUserById(userId);
    if (!user) throw new Error('User not found');

    const skills = [...(user.skills || []), skill];

    await db.updateItem(`user#${userId}`, 'profile', {
      skills,
      updatedAt: new Date().toISOString()
    });
  }

  async removeSkillFromUser(userId: string, skillId: string): Promise<void> {
    const user = await this.getUserById(userId);
    if (!user) throw new Error('User not found');

    const skills = (user.skills || []).filter(s => s.skillId !== skillId);

    await db.updateItem(`user#${userId}`, 'profile', {
      skills,
      updatedAt: new Date().toISOString()
    });
  }
}

export const authService = new AuthService();
