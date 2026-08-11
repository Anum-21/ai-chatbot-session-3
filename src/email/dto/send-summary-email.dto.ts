import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class SendSummaryEmailDto {
  @ApiProperty({
    description: 'Recipient email address',
    example: 'you@example.com',
  })
  @IsEmail()
  to: string;

  @ApiProperty({
    description: 'Conversation summary or message body to include in the email',
    example:
      'User asked about LLMs. Anum explained Large Language Models in simple terms.',
    minLength: 2,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  summary: string;

  @ApiPropertyOptional({
    description: 'Optional custom email subject',
    example: 'Anum Chatbot Conversation Summary',
  })
  @IsOptional()
  @IsString()
  @MinLength(2)
  subject?: string;
}
