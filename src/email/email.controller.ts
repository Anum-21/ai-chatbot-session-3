import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiBody,
  ApiOkResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SendSummaryEmailDto } from './dto/send-summary-email.dto';
import { EmailService } from './email.service';

@ApiTags('email')
@Controller('email')
export class EmailController {
  constructor(private readonly emailService: EmailService) {}

  @Post('summary')
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: SendSummaryEmailDto })
  @ApiOkResponse({
    description: 'Conversation summary email sent through Resend',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        id: { type: 'string', example: '49a3999c-xxxx-xxxx-xxxx-xxxxxxxxxxxx' },
        message: {
          type: 'string',
          example: 'Conversation summary email sent successfully.',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Invalid request body',
  })
  @ApiServiceUnavailableResponse({
    description: 'RESEND_API_KEY is missing from the environment',
  })
  @ApiBadGatewayResponse({
    description: 'Resend API failed to send the email',
  })
  async sendSummary(@Body() dto: SendSummaryEmailDto) {
    return this.emailService.sendConversationSummary(dto);
  }
}
