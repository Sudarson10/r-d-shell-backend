import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2
} from 'aws-lambda';
import { getUsers, User } from './services/users.service';
import { authenticate } from './services/auth.service';
import { createAccessToken } from './services/token.service';
type ListUsers = () => Promise<User[]>;
type Event = Pick<APIGatewayProxyEventV2, 'routeKey'>;

function json(statusCode: number, data: unknown): APIGateWayResponse {
  return {
    statusCode,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store'
    },
    body: JSON.stringify(data)
  };
}
type APIGateWayResponse = APIGatewayProxyStructuredResultV2;

// API Gateway HTTP API payload format 2.0 supplies event.routeKey.
export function createHandler(listUsers: ListUsers) {
  return async (event: Event): Promise<APIGateWayResponse> => {
    if (event.routeKey !== 'GET /users') {
      return json(404, { message: 'Route not found' });
    }
    try {
      return json(200, await listUsers());
    } catch (error) {
      // Do not log passwords, request bodies or raw SQL.
      console.error('Database read failed', (error as { code?: string })?.code || 'UNKNOWN');
      return json(500, { message: 'Unable to retrieve users' });
    }
  };
}
export async function login(event: APIGatewayProxyEventV2): Promise<APIGateWayResponse> {

    let body: {
        username?: unknown;
        password?: unknown;
    } | null;

    try {

        const rawBody = event.isBase64Encoded
            ? Buffer.from(event.body ?? '', 'base64').toString('utf8')
            : event.body ?? '';

        body = JSON.parse(rawBody);

    } catch {

        return json(400, {
            message: 'Invalid JSON request'
        });
    }

    if (
        typeof body?.username !== 'string' ||
        typeof body?.password !== 'string' ||
        !body.username.trim() ||
        body.username.length > 100 ||
        !body.password ||
        body.password.length > 128
    ) {
        return json(400, {
            message: 'Valid username and password are required'
        });
    }

    try {

        const user = await authenticate(
            body.username.trim(),
            body.password
        );

        if (!user) {
            return json(401, {
                message: 'Invalid username or password'
            });
        }

        const accessToken = createAccessToken(user);

        return json(200, {
        authenticated: true,
        message: 'Login successful',
        user: user,
        accessToken: accessToken,
        tokenType: 'Bearer',
        expiresIn: 900
        });
    } catch (error) {

        console.error(
            'Authentication failed',
            (error as { code?: string })?.code || 'UNKNOWN'
        );

        return json(500, {
            message: 'Internal server error'
        });
    }
}
export const handler = createHandler(getUsers);
