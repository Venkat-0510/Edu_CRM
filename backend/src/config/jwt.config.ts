import { registerAs } from '@nestjs/config';

export default registerAs('jwt', () => ({
  secret: process.env.JWT_SECRET || 'super_secret_vtech_crm_key_2026',
  expiresIn: process.env.JWT_EXPIRATION || '1d',
}));