import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2
} from 'aws-lambda';
import { getUsers, User } from './services/users.service';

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

export const handler = createHandler(getUsers);
