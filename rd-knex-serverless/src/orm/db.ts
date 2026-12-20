import knex, { Knex } from 'knex';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

// Keep the connection pool small and reuse it across warm Lambda invocations.
// Lambda's private subnet does not need Internet access to connect to RDS.
export function createDb(): Knex {
  const database = requiredEnv('DB_NAME');
  if (database !== 'login_db') throw new Error('Expected DB_NAME=login_db');
  // Bundle the regional AWS RDS root CAs rather than depending on a runtime file.
  // __dirname is dist/orm in Lambda, so this resolves to /var/task/certificates/rds.pem.
  const caPath = process.env.RDS_CA_PATH || resolve(__dirname, '../../certificates/rds.pem');
  // mysql2 supports hostname verification; Knex's shared MySQL SSL typing is narrower.
  const ssl = { ca: readFileSync(caPath, 'utf8'), rejectUnauthorized: true, verifyIdentity: true };
  return knex({
    client: 'mysql2',
    connection: {
      host: requiredEnv('DB_HOST'),
      port: 3306,
      user: requiredEnv('DB_USER'),
      password: requiredEnv('DB_PASSWORD'),
      database,
      connectTimeout: 5000,
      enableKeepAlive: true,
      ssl
    },
    pool: { min: 0, max: 1, idleTimeoutMillis: 10000 },
    acquireConnectionTimeout: 7000
  });
}

let db: Knex | undefined;
export function getDb(): Knex {
  return db ??= createDb();
}
