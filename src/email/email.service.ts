import {
  BadGatewayException,
  Injectable,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { SendSummaryEmailDto } from './dto/send-summary-email.dto';

const PLACEHOLDER_KEYS = new Set([
  '',
  're_your_api_key',
  'your-resend-api-key',
  'your-api-key',
]);

@Injectable()
export class EmailService {
  constructor(private readonly configService: ConfigService) {}

  private getApiKey(): string | null {
    const raw = this.configService.get<string>('RESEND_API_KEY');
    const apiKey = raw?.trim() ?? '';

    if (!apiKey || PLACEHOLDER_KEYS.has(apiKey)) {
      return null;
    }

    return apiKey;
  }

  private getFromAddress(): string {
    return (
      this.configService.get<string>('RESEND_FROM_EMAIL')?.trim() ||
      'Anum Chatbot <onboarding@resend.dev>'
    );
  }

  async sendConversationSummary(dto: SendSummaryEmailDto): Promise<{
    success: boolean;
    id: string;
    message: string;
  }> {
    const apiKey = this.getApiKey();

    if (!apiKey) {
      throw new ServiceUnavailableException(
        'RESEND_API_KEY is not configured. Open ai-chatbot/.env, set RESEND_API_KEY from https://resend.com/api-keys, save the file, then restart the server.',
      );
    }

    const subject = dto.subject?.trim() || 'Anum Chatbot Conversation Summary';
    const from = this.getFromAddress();
    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #111827;">
        <h2 style="margin-bottom: 8px;">Anum Chatbot Summary</h2>
        <p><strong>Chatbot:</strong> Anum</p>
        <p><strong>Subject:</strong> ${this.escapeHtml(subject)}</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 16px 0;" />
        <p style="white-space: pre-wrap;">${this.escapeHtml(dto.summary.trim())}</p>
        <p style="margin-top: 24px; color: #6b7280; font-size: 12px;">
          Sent by the Anum NestJS chatbot email integration.
        </p>
      </div>
    `;

    try {
      const resend = new Resend(apiKey);
      const { data, error } = await resend.emails.send({
        from,
        to: [dto.to],
        subject,
        html,
      });

      if (error) {
        throw new BadGatewayException(
          error.message || 'Failed to send email through Resend.',
        );
      }

      if (!data?.id) {
        throw new InternalServerErrorException(
          'Resend did not return an email id.',
        );
      }

      return {
        success: true,
        id: data.id,
        message: 'Conversation summary email sent successfully.',
      };
    } catch (error) {
      if (
        error instanceof ServiceUnavailableException ||
        error instanceof BadGatewayException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new BadGatewayException(
        'Failed to send email through the Resend API.',
      );
    }
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
