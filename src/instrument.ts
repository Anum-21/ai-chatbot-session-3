import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import * as Sentry from '@sentry/nestjs';

function loadEnvFile(fileName: string) {
  const filePath = join(process.cwd(), fileName);
  if (!existsSync(filePath)) {
    return;
  }

  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex <= 0) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

// Load env before Sentry init (instrument runs before ConfigModule)
loadEnvFile('.env.local');
loadEnvFile('.env');

const sentryDsn = process.env.SENTRY_DSN?.trim();

Sentry.init({
  dsn: sentryDsn || undefined,
  enabled: Boolean(sentryDsn),
  environment: process.env.NODE_ENV || 'development',
  // Keep sampling modest for a student/dev project
  tracesSampleRate: 0.1,
  sendDefaultPii: false,
});
