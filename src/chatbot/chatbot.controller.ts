import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiBody,
  ApiOkResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ChatbotService } from './chatbot.service';
import { ChatDto } from './dto/chat.dto';

@ApiTags('chat')
@Controller('chat')
export class ChatbotController {
  constructor(private readonly chatbotService: ChatbotService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: ChatDto })
  @ApiOkResponse({
    description: 'AI-generated chatbot reply',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'Hello! How can I help you today?',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Invalid request body (message missing or too short)',
  })
  @ApiServiceUnavailableResponse({
    description: 'GEMINI_API_KEY is missing from the environment',
  })
  @ApiBadGatewayResponse({
    description: 'The Gemini AI provider failed to return a response',
  })
  async chat(@Body() chatDto: ChatDto) {
    return this.chatbotService.chat(chatDto.message, chatDto.history ?? []);
  }
}
