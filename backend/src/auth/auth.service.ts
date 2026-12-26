import {
  BadRequestException,
  ConflictException,
  Injectable,
  OnModuleDestroy,
  UnauthorizedException,
} from '@nestjs/common';
import {
  createHash,
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
} from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keyLength: number,
) => Promise<Buffer>;

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type User = { id: string; name: string; email: string };
type UserRow = User & { password_hash: string };

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

async function verifyPassword(password: string, stored: string) {
  const [salt, key] = stored.split(':').map((part) => Buffer.from(part, 'hex'));
  return timingSafeEqual(await scryptAsync(password, salt, 64), key);
}

// Verified against when the email is unknown, so response time doesn't reveal
// which emails have accounts.
const DUMMY_HASH = `${'00'.repeat(16)}:${'00'.repeat(64)}`;

// Only a hash of each session token is stored, so a leaked database can't be
// used to log in.
const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

function field(body: unknown, name: string): string {
  const value = (body as Record<string, unknown> | null | undefined)?.[name];
  return typeof value === 'string' ? value : '';
}

@Injectable()
export class AuthService implements OnModuleDestroy {
  private readonly db: DatabaseSync;

  constructor() {
    const path = process.env.DATABASE_PATH ?? 'data/neo.db';
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL
      );
    `);
  }

  onModuleDestroy() {
    this.db.close();
  }

  async signup(body: unknown): Promise<User> {
    const name = field(body, 'name').trim();
    const email = field(body, 'email').trim().toLowerCase();
    const password = field(body, 'password');

    if (!name || name.length > 100) {
      throw new BadRequestException('Enter your name (up to 100 characters).');
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Enter a valid email address.');
    }
    if (password.length < 8 || password.length > 128) {
      throw new BadRequestException('Password must be 8 to 128 characters.');
    }

    const user = { id: randomUUID(), name, email };
    const { changes } = this.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)
         ON CONFLICT(email) DO NOTHING`,
      )
      .run(user.id, name, email, await hashPassword(password));
    if (Number(changes) === 0) {
      throw new ConflictException('An account with this email already exists.');
    }
    return user;
  }

  async login(body: unknown): Promise<User> {
    const email = field(body, 'email').trim().toLowerCase();
    const password = field(body, 'password').slice(0, 129);
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email) as UserRow | undefined;

    const valid = await verifyPassword(
      password,
      row?.password_hash ?? DUMMY_HASH,
    );
    if (!row || !valid) {
      throw new UnauthorizedException('Incorrect email or password.');
    }
    return { id: row.id, name: row.name, email: row.email };
  }

  createSession(userId: string): string {
    const now = Date.now();
    this.db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
    const token = randomBytes(32).toString('hex');
    this.db
      .prepare(
        'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
      )
      .run(hashToken(token), userId, now + SESSION_TTL_MS);
    return token;
  }

  getUser(token: string | undefined): User | undefined {
    if (!token) return undefined;
    const row = this.db
      .prepare(
        `SELECT u.id, u.name, u.email FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ?`,
      )
      .get(hashToken(token), Date.now());
    return row as User | undefined;
  }

  deleteSession(token: string | undefined) {
    if (!token) return;
    this.db
      .prepare('DELETE FROM sessions WHERE token_hash = ?')
      .run(hashToken(token));
  }
}
