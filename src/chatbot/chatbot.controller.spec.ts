import { Test, TestingModule } from '@nestjs/testing';
import { ChatbotController } from './chatbot.controller';
import { ChatbotService } from './chatbot.service';

describe('ChatbotController', () => {
  let controller: ChatbotController;
  let service: { chat: jest.Mock };

  beforeEach(async () => {
    service = {
      chat: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChatbotController],
      providers: [
        {
          provide: ChatbotService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<ChatbotController>(ChatbotController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return the chatbot service response', async () => {
    const result = { message: 'Hello from AI' };
    service.chat.mockResolvedValue(result);

    await expect(controller.chat({ message: 'hello' })).resolves.toEqual(
      result,
    );
    expect(service.chat).toHaveBeenCalledWith('hello', []);
  });
});
