import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  // Moved off "/" so the chatbot UI can be served at the root URL
  @Get('health')
  getHello(): string {
    return this.appService.getHello();
  }
}
