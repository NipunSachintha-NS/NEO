import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

const account = {
  name: 'Test User',
  email: 'test@example.com',
  password: 'correct-horse',
};

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    process.env.DATABASE_PATH = ':memory:';
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterEach(() => app.close());

  it('signs up, stays logged in, and logs out', async () => {
    const agent = request.agent(app.getHttpServer());
    await agent.get('/auth/me').expect(401);

    const signup = await agent.post('/auth/signup').send(account).expect(201);
    expect(signup.body).not.toHaveProperty('password_hash');
    const cookie = signup.headers['set-cookie'][0];
    expect(cookie).toContain('HttpOnly');

    const me = await agent.get('/auth/me').expect(200);
    expect(me.body).toMatchObject({ name: 'Test User', email: account.email });

    await agent.post('/auth/logout').expect(200);
    // The old token must be dead on the server, not just cleared client-side.
    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', cookie.split(';')[0])
      .expect(401);
  });

  it('logs in only with the right password', async () => {
    const server = app.getHttpServer();
    await request(server).post('/auth/signup').send(account).expect(201);
    await request(server)
      .post('/auth/login')
      .send({ email: 'TEST@example.com', password: account.password })
      .expect(200);
    await request(server)
      .post('/auth/login')
      .send({ ...account, password: 'wrong-password' })
      .expect(401);
    await request(server)
      .post('/auth/login')
      .send({ ...account, email: 'nobody@example.com' })
      .expect(401);
  });

  it('rejects duplicate and invalid signups', async () => {
    const server = app.getHttpServer();
    await request(server).post('/auth/signup').send(account).expect(201);
    await request(server).post('/auth/signup').send(account).expect(409);
    await request(server)
      .post('/auth/signup')
      .send({ ...account, email: 'a@b.co', password: 'short' })
      .expect(400);
    await request(server).post('/auth/signup').expect(400);
  });
});
