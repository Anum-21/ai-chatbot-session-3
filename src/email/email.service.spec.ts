import { ConfigService } from '@nestjs/config';
import { ServiceUnavailableException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EmailService } from './email.service';

const sendMock = jest.fn();

jest.mock('resend', () => {
  return {
    Resend: jest.fn().mockImplementation(() => ({
      emails: {
        send: sendMock,
      },
    })),
  };
});

describe('EmailService', () => {
  let service: EmailService;
  let configService: { get: jest.Mock };

  beforeEach(async () => {
    sendMock.mockReset();
    configService = {
      get: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailService,
        {
          provide: ConfigService,
          useValue: configService,
        },
      ],
    }).compile();

    service = module.get<EmailService>(EmailService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should throw when RESEND_API_KEY is missing', async () => {
    configService.get.mockReturnValue(undefined);

    await expect(
      service.sendConversationSummary({
        to: 'you@example.com',
        summary: 'Test summary',
      }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('should send a conversation summary email', async () => {
    configService.get.mockImplementation((key: string) => {
      if (key === 'RESEND_API_KEY') {
        return 're_test_key';
      }
      if (key === 'RESEND_FROM_EMAIL') {
        return 'Anum Chatbot <onboarding@resend.dev>';
      }
      return undefined;
    });

    sendMock.mockResolvedValue({
      data: { id: 'email_123' },
      error: null,
    });

    await expect(
      service.sendConversationSummary({
        to: 'you@example.com',
        summary: 'User asked about LLMs.',
        subject: 'Anum Summary',
      }),
    ).resolves.toEqual({
      success: true,
      id: 'email_123',
      message: 'Conversation summary email sent successfully.',
    });

    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: ['you@example.com'],
        subject: 'Anum Summary',
        from: 'Anum Chatbot <onboarding@resend.dev>',
      }),
    );
  });
});
