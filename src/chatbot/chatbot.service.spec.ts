import { ConfigService } from '@nestjs/config';
import { ServiceUnavailableException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ChatbotService } from './chatbot.service';

const sendMessageMock = jest.fn();
const startChatMock = jest.fn();

jest.mock('@google/generative-ai', () => {
  class GoogleGenerativeAIFetchError extends Error {
    status?: number;

    constructor(message: string, status?: number) {
      super(message);
      this.status = status;
    }
  }

  return {
    GoogleGenerativeAIFetchError,
    GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
      getGenerativeModel: jest.fn().mockReturnValue({
        startChat: startChatMock,
      }),
    })),
  };
});

describe('ChatbotService', () => {
  let service: ChatbotService;
  let configService: { get: jest.Mock };

  beforeEach(async () => {
    sendMessageMock.mockReset();
    startChatMock.mockReset();
    startChatMock.mockReturnValue({
      sendMessage: sendMessageMock,
    });

    configService = {
      get: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatbotService,
        {
          provide: ConfigService,
          useValue: configService,
        },
      ],
    }).compile();

    service = module.get<ChatbotService>(ChatbotService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should throw when GEMINI_API_KEY is missing', async () => {
    configService.get.mockReturnValue(undefined);

    await expect(service.chat('hello')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('should throw when GEMINI_API_KEY is a placeholder', async () => {
    configService.get.mockReturnValue('your-gemini-api-key');

    await expect(service.chat('hello')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('should return the AI reply and pass conversation history', async () => {
    configService.get.mockImplementation((key: string) => {
      if (key === 'GEMINI_API_KEY') {
        return 'test-gemini-key';
      }
      if (key === 'GEMINI_MODEL') {
        return 'gemini-3.6-flash';
      }
      return undefined;
    });

    sendMessageMock.mockResolvedValue({
      response: {
        text: () => 'Hello from Gemini',
      },
    });

    const history = [
      { role: 'user' as const, content: 'Explain LLM' },
      { role: 'assistant' as const, content: 'An LLM is...' },
    ];

    await expect(service.chat('what did I ask?', history)).resolves.toEqual({
      message: 'Hello from Gemini',
    });

    expect(startChatMock).toHaveBeenCalledWith({
      history: [
        { role: 'user', parts: [{ text: 'Explain LLM' }] },
        { role: 'model', parts: [{ text: 'An LLM is...' }] },
      ],
    });
    expect(sendMessageMock).toHaveBeenCalledWith('what did I ask?');
  });
});
