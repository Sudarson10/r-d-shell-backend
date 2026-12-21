import { createDb, requiredEnv } from './db';
import { hashPassword } from '../services/password.service';

export async function initializeAppUsers() {

    const adminPassword = requiredEnv('APP_ADMIN_PASSWORD');
    const authDbPassword = requiredEnv('AUTH_DB_PASSWORD');

    if (
        adminPassword.length < 16 ||
        adminPassword.length > 128 ||
        authDbPassword.length < 16 ||
        adminPassword === authDbPassword
    ) {
        throw new Error('Invalid password configuration');
    }

    const db = createDb();

    try {

        const tableExists = await db.schema.hasTable('app_users');

        if (!tableExists) {

            await db.schema.createTable('app_users', table => {

                table.increments('user_id').primary();

                table.string('username', 100)
                    .notNullable()
                    .unique();

                table.string('password_hash', 255)
                    .notNullable();

                table.string('email', 254)
                    .nullable();

                table.enu('role', ['ADMIN', 'USER'])
                    .notNullable()
                    .defaultTo('USER');

                table.boolean('is_active')
                    .notNullable()
                    .defaultTo(true);

                table.timestamp('created_at')
                    .defaultTo(db.fn.now());

                table.timestamp('updated_at')
                    .defaultTo(db.fn.now());
            });
        }

        const existingUser = await db('app_users')
            .where({ username: 'demo_admin' })
            .first();

        if (!existingUser) {

            const passwordHash = await hashPassword(adminPassword);

            await db('app_users').insert({
                username: 'demo_admin',
                password_hash: passwordHash,
                role: 'ADMIN',
                is_active: true
            });
        }

        await db.raw(
            "CREATE USER IF NOT EXISTS 'auth_reader'@'%' IDENTIFIED BY ? REQUIRE SSL",
            [authDbPassword]
        );

        await db.raw(
            "ALTER USER 'auth_reader'@'%' IDENTIFIED BY ? REQUIRE SSL",
            [authDbPassword]
        );

        await db.raw(`
            GRANT SELECT (
                user_id,
                username,
                password_hash,
                role,
                is_active
            )
            ON login_db.app_users
            TO 'auth_reader'@'%'
        `);

        return {
            message: 'Authentication table initialized successfully',
            username: 'demo_admin',
            databaseUser: 'auth_reader'
        };

    } catch (error) {

        console.error(
            'Database initialization failed',
            (error as { code?: string })?.code || 'UNKNOWN'
        );

        throw new Error('Table initialization failed');

    } finally {

        await db.destroy();
    }
}