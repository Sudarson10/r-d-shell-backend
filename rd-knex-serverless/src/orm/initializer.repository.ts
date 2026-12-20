import type { Knex } from 'knex';
import { createDb, requiredEnv } from './db';

// Create the demo schema and the restricted reader using an admin connection.
export async function initializeDatabase() {
  const password = requiredEnv('APP_DB_PASSWORD');
  if (password.length < 16) throw new Error('APP_DB_PASSWORD must be at least 16 characters');
  let db: Knex | undefined;
  try {
    db = createDb();
    if (!(await db.schema.hasTable('users'))) {
      await db.schema.createTable('users', table => {
        table.increments('user_id').primary();
        table.string('username', 100).notNullable().unique();
      });
    }
    // Seed only fictional records. There is intentionally no login password yet.
    await db('users')
      .insert([{ username: 'demo_user_01' }, { username: 'demo_user_02' }, { username: 'demo_user_03' }])
      .onConflict('username')
      .ignore();

    // The administrative connection is used only here.
    // Use bindings for the secret and a fixed, narrowly scoped SQL account name.
    await db.raw("CREATE USER IF NOT EXISTS 'login_reader'@'%' IDENTIFIED BY ? REQUIRE SSL", [password]);
    await db.raw("ALTER USER 'login_reader'@'%' IDENTIFIED BY ? REQUIRE SSL", [password]);
    // Column-level privileges: this API cannot read any future password hash.
    await db.raw("GRANT SELECT (user_id, username) ON login_db.users TO 'login_reader'@'%'");

    const [{ count }] = await db('users').count({ count: '*' });
    return { status: 'initialized', records: Number(count), applicationUser: 'login_reader' };
  } catch (error) {
    console.error('Database initialization failed', (error as { code?: string })?.code || 'UNKNOWN');
    throw new Error('Initialization failed. Check CloudWatch for the database error code.');
  } finally {
    await db?.destroy();
  }
}
