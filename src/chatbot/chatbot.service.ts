import {
  BadGatewayException,
  Injectable,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Content,
  GoogleGenerativeAI,
  GoogleGenerativeAIFetchError,
} from '@google/generative-ai';
import { ChatHistoryItemDto } from './dto/chat.dto';

const PLACEHOLDER_KEYS = new Set([
  '',
  'your-gemini-api-key',
  'your-api-key',
  'AIzaSy-your-key-here',
]);

// Keep recent context without sending huge payloads
const MAX_HISTORY_ITEMS = 20;

@Injectable()
export class ChatbotService {
  constructor(private readonly configService: ConfigService) {}

  private getApiKey(): string | null {
    const raw = this.configService.get<string>('GEMINI_API_KEY');
    const apiKey = raw?.trim() ?? '';

    if (!apiKey || PLACEHOLDER_KEYS.has(apiKey)) {
      return null;
    }

    return apiKey;
  }

  private toGeminiHistory(history: ChatHistoryItemDto[] = []): Content[] {
    return history
      .slice(-MAX_HISTORY_ITEMS)
      .filter((item) => item.content?.trim())
      .map((item) => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: item.content.trim() }],
      }));
  }

  async chat(
    message: string,
    history: ChatHistoryItemDto[] = [],
  ): Promise<{ message: string }> {
    const apiKey = this.getApiKey();

    if (!apiKey) {
      throw new ServiceUnavailableException(
        'GEMINI_API_KEY is not configured. Open ai-chatbot/.env, set GEMINI_API_KEY from https://aistudio.google.com/apikey, save the file, then restart the server.',
      );
    }

    const modelName =
      this.configService.get<string>('GEMINI_MODEL')?.trim() ||
      'gemini-3.6-flash';

    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: [
          'You are Anum, a professional AI chatbot assistant.',
          'Write clear, polished, and concise responses.',
          'Be helpful and confident without sounding casual or overly chatty.',
          'Use Markdown for structure when it improves readability: **bold** for key terms, short bullet lists, and small headings if needed.',
          'Do not dump raw asterisks without valid Markdown.',
          'Remember and use the conversation history when answering follow-up questions.',
          'Avoid repeating long self-introductions unless the user asks who you are.',
          "Match the user's requested complexity (for example, use simple wording when asked).",
        ].join(' '),
      });

      const chatSession = model.startChat({
        history: this.toGeminiHistory(history),
      });
      const result = await chatSession.sendMessage(message);
      const reply = result.response.text()?.trim();

      if (!reply) {
        throw new InternalServerErrorException(
          'The AI returned an empty response.',
        );
      }

      return { message: reply };
    } catch (error) {
      if (
        error instanceof ServiceUnavailableException ||
        error instanceof InternalServerErrorException ||
        error instanceof BadGatewayException
      ) {
        throw error;
      }

      if (error instanceof GoogleGenerativeAIFetchError) {
        if (error.status === 400 || error.status === 403) {
          throw new BadGatewayException(
            'Gemini rejected the API key. Check that GEMINI_API_KEY is correct.',
          );
        }

        if (error.status === 404) {
          throw new BadGatewayException(
            'The configured Gemini model is unavailable. Update GEMINI_MODEL in your .env file.',
          );
        }

        if (error.status === 429) {
          throw new BadGatewayException(
            'Gemini rate limit reached. Please wait a moment and try again.',
          );
        }

        throw new BadGatewayException(
          'Failed to get a response from the Gemini AI service.',
        );
      }

      if (
        typeof error === 'object' &&
        error !== null &&
        'status' in error &&
        typeof (error as { status?: unknown }).status === 'number'
      ) {
        const status = (error as { status: number }).status;
        if (status === 404) {
          throw new BadGatewayException(
            'The configured Gemini model is unavailable. Update GEMINI_MODEL in your .env file.',
          );
        }
        if (status === 429) {
          throw new BadGatewayException(
            'Gemini rate limit reached. Please wait a moment and try again.',
          );
        }
      }

      throw new InternalServerErrorException(
        'An unexpected error occurred while contacting the AI service.',
      );
    }
  }
}
