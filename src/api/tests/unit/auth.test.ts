import { AuthService } from '../../src/services/auth';
import bcrypt from 'bcryptjs';

jest.mock('../../src/services/database', () => ({
  db: {
    putItem: jest.fn(),
    getItem: jest.fn(),
    updateItem: jest.fn(),
    query: jest.fn(),
    scan: jest.fn(),
    deleteItem: jest.fn(),
  },
}));

jest.mock('bcryptjs');

describe('AuthService', () => {
  let authService: AuthService;
  const mockBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;

  beforeEach(() => {
    authService = new AuthService();
    jest.clearAllMocks();
  });

  describe('hashPassword', () => {
    it('should hash a password', async () => {
      const password = 'testPassword123';
      const hash = 'hashedPassword';

      mockBcrypt.hash.mockResolvedValue(hash as never);

      const result = await authService.hashPassword(password);

      expect(mockBcrypt.hash).toHaveBeenCalledWith(password, 10);
      expect(result).toBe(hash);
    });
  });

  describe('comparePassword', () => {
    it('should return true for matching passwords', async () => {
      const password = 'testPassword123';
      const hash = 'hashedPassword';

      mockBcrypt.compare.mockResolvedValue(true as never);

      const result = await authService.comparePassword(password, hash);

      expect(mockBcrypt.compare).toHaveBeenCalledWith(password, hash);
      expect(result).toBe(true);
    });

    it('should return false for non-matching passwords', async () => {
      const password = 'testPassword123';
      const hash = 'hashedPassword';

      mockBcrypt.compare.mockResolvedValue(false as never);

      const result = await authService.comparePassword(password, hash);

      expect(result).toBe(false);
    });
  });

  describe('generateToken', () => {
    it('should generate a valid JWT token', () => {
      const payload = {
        userId: 'user-123',
        email: 'test@example.com',
        name: 'Test User'
      };

      const token = authService.generateToken(payload);

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });
  });

  describe('verifyToken', () => {
    it('should verify a valid token', () => {
      const payload = {
        userId: 'user-123',
        email: 'test@example.com',
        name: 'Test User'
      };

      const token = authService.generateToken(payload);
      const decoded = authService.verifyToken(token);

      expect(decoded).toMatchObject(payload);
    });

    it('should return null for invalid token', () => {
      const decoded = authService.verifyToken('invalid-token');
      expect(decoded).toBeNull();
    });
  });
});
