import type {
  MySQLCredentials,
  MySQLSyncResponse,
  MySQLTestResponse,
  SyncPayload,
} from '../types/survey';

type CredInput = Pick<MySQLCredentials, 'host' | 'port' | 'username' | 'password' | 'database_name'>;

export async function testMySQLConnection(credentials: CredInput): Promise<MySQLTestResponse> {
  try {
    const res = await fetch('/api/mysql/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credentials }),
    });
    const data = (await res.json()) as MySQLTestResponse;
    return data;
  } catch {
    return {
      ok: false,
      message: 'Device is offline or sync service is unreachable. Your surveys remain safe in SQLite.',
    };
  }
}

export async function syncPayloadToMySQL(
  credentials: CredInput,
  payload: SyncPayload
): Promise<MySQLSyncResponse> {
  try {
    const res = await fetch('/api/mysql/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credentials, payload }),
    });
    const data = (await res.json()) as MySQLSyncResponse;
    return data;
  } catch {
    return {
      ok: false,
      message: 'Unable to reach sync endpoint while offline. Export a .sql file or retry when back at Barangay Hall.',
    };
  }
}
