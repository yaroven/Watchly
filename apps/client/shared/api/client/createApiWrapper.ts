import { ApiRequestFn, ClientFactory } from "@shared/api/client/createBaseClient";
import formatBearerToken from "@shared/api/client/formatBearerToken";

export default function createApiWrapper(createClient: ClientFactory) {
  const api = createClient();

  function createOperation<Args extends unknown[], T>(requestFn: ApiRequestFn<Args, T>) {
    const operation = async (...args: Args): Promise<T> => requestFn(api, ...args);

    operation.jwt = async (token: string, ...args: Args): Promise<T> => {
      const client = createClient({ headers: { Authorization: formatBearerToken(token) } });
      return requestFn(client, ...args);
    };

    operation.unauthenticated = async (...args: Args): Promise<T> => {
      const client = createClient({ headers: { Authorization: false } });
      return requestFn(client, ...args);
    };

    return operation;
  }

  return { api, createOperation };
}
