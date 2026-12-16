import appConfig from './app.config';
import databaseConfig from './database.config';
import redisConfig from './redis.config';
import awsConfig from './aws.config';
import jwtConfig from './jwt.config';

export const configurations = [appConfig, databaseConfig, redisConfig, awsConfig, jwtConfig];
