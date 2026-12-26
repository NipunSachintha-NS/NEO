import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';
import { AuthService, SESSION_TTL_MS, type User } from './auth.service.js';

const SESSION_COOKIE = 'neo_session';

const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

function sessionToken(req: Request): string | undefined {
  const prefix = `${SESSION_COOKIE}=`;
  return req.headers.cookie
    ?.split('; ')
    .find((cookie) => cookie.startsWith(prefix))
    ?.slice(prefix.length);
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('signup')
  async signup(
    @Body() body: unknown,
    @Res({ passthrough: true }) res: Response,
  ): Promise<User> {
    return this.startSession(await this.auth.signup(body), res);
  }

  @Post('login')
  @HttpCode(200)
  async login(
    @Body() body: unknown,
    @Res({ passthrough: true }) res: Response,
  ): Promise<User> {
    return this.startSession(await this.auth.login(body), res);
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    this.auth.deleteSession(sessionToken(req));
    res.clearCookie(SESSION_COOKIE, cookieOptions());
    return { ok: true };
  }

  @Get('me')
  me(@Req() req: Request, @Res({ passthrough: true }) res: Response): User {
    res.setHeader('Cache-Control', 'no-store');
    const user = this.auth.getUser(sessionToken(req));
    if (!user) throw new UnauthorizedException('Not logged in.');
    return user;
  }

  private startSession(user: User, res: Response): User {
    res.cookie(SESSION_COOKIE, this.auth.createSession(user.id), {
      ...cookieOptions(),
      maxAge: SESSION_TTL_MS,
    });
    return user;
  }
}
