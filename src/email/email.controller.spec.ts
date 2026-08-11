import { Test, TestingModule } from '@nestjs/testing';
import { EmailController } from './email.controller';
import { EmailService } from './email.service';

describe('EmailController', () => {
  let controller: EmailController;
  let service: { sendConversationSummary: jest.Mock };

  beforeEach(async () => {
    service = {
      sendConversationSummary: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmailController],
      providers: [
        {
          provide: EmailService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<EmailController>(EmailController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return the email service response', async () => {
    const result = {
      success: true,
      id: 'email_123',
      message: 'Conversation summary email sent successfully.',
    };
    service.sendConversationSummary.mockResolvedValue(result);

    const dto = {
      to: 'you@example.com',
      summary: 'Test summary',
    };

    await expect(controller.sendSummary(dto)).resolves.toEqual(result);
    expect(service.sendConversationSummary).toHaveBeenCalledWith(dto);
  });
});
