 import { sign, verify } from 'jsonwebtoken';

const ISSUER = 'rd-login-api';
const AUDIENCE = 'rd-portal';
const TOKEN_EXPIRY = 900;

interface TokenUser {
  user_id: number;
  username: string;
  role: string;
}

function getSecret(): Buffer {
  const secret = process.env.JWT_SECRET;

  if (!secret || !/^[a-fA-F0-9]{64}$/.test(secret)) {
    throw new Error('Invalid JWT_SECRET configuration');
  }

  return Buffer.from(secret, 'hex');
}

export function createAccessToken(user: TokenUser): string {
  return sign(
    {
      username: user.username,
      role: user.role
    },
    getSecret(),
    {
      algorithm: 'HS256',
      subject: String(user.user_id),
      issuer: ISSUER,
      audience: AUDIENCE,
      expiresIn: TOKEN_EXPIRY
    }
  );
}

export function verifyAccessToken(token: string): TokenUser {
  const decoded = verify(token, getSecret(), {
    algorithms: ['HS256'],
    issuer: ISSUER,
    audience: AUDIENCE
  });

  if (
    typeof decoded === 'string' ||
    typeof decoded.sub !== 'string' ||
    typeof decoded.username !== 'string' ||
    typeof decoded.exp !== 'number' ||
    !['ADMIN', 'USER'].includes(decoded.role)
  ) {
    throw new Error('Invalid token payload');
  }

  const userId = Number(decoded.sub);

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new Error('Invalid user ID');
  }

  return {
    user_id: userId,
    username: decoded.username,
    role: decoded.role
  };
}