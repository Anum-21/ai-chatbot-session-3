import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { ChatbotService } from './../src/chatbot/chatbot.service';
import { EmailService } from './../src/email/email.service';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ChatbotService)
      .useValue({
        chat: jest.fn().mockResolvedValue({
          message: 'Hello from AI',
        }),
      })
      .overrideProvider(EmailService)
      .useValue({
        sendConversationSummary: jest.fn().mockResolvedValue({
          success: true,
          id: 'email_123',
          message: 'Conversation summary email sent successfully.',
        }),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    await app.init();
  });

  it('/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect('Hello World!');
  });

  it('/chat (POST)', () => {
    return request(app.getHttpServer())
      .post('/chat')
      .send({ message: 'hello' })
      .expect(200)
      .expect({ message: 'Hello from AI' });
  });

  it('/chat (POST) rejects invalid body', () => {
    return request(app.getHttpServer())
      .post('/chat')
      .send({ message: 'a' })
      .expect(400);
  });

  it('/email/summary (POST)', () => {
    return request(app.getHttpServer())
      .post('/email/summary')
      .send({
        to: 'you@example.com',
        summary: 'User asked about LLMs. Anum explained them clearly.',
      })
      .expect(200)
      .expect({
        success: true,
        id: 'email_123',
        message: 'Conversation summary email sent successfully.',
      });
  });

  it('/email/summary (POST) rejects invalid email', () => {
    return request(app.getHttpServer())
      .post('/email/summary')
      .send({
        to: 'not-an-email',
        summary: 'Test summary',
      })
      .expect(400);
  });

  it('/debug/sentry-test (GET) throws intentional test error', () => {
    return request(app.getHttpServer()).get('/debug/sentry-test').expect(500);
  });

  afterEach(async () => {
    await app.close();
  });
});
