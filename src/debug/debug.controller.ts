import { Controller, Get } from '@nestjs/common';
import {
  ApiInternalServerErrorResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('debug')
@Controller('debug')
export class DebugController {
  @Get('sentry-test')
  @ApiOperation({
    summary: 'Intentionally throw a test error for Sentry verification',
    description:
      'SAFE TEST ENDPOINT ONLY. Throws a clearly marked error so Session 3 monitoring can be verified in the Sentry dashboard. Does not expose secrets.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Intentional Sentry test error',
  })
  triggerSentryTestError(): never {
    throw new Error(
      'SENTRY_TEST_ERROR: intentional test error from Anum NestJS backend for Session 3 monitoring verification. No secrets are included.',
    );
  }
}
