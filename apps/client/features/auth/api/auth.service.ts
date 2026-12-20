import { createOperation } from "@shared/api/client";
import parseResponse from "@shared/api/client/parseResponse";
import { type AuthSession, authSessionSchema } from "../schemas/auth";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
}

const AuthService = {
  login: createOperation(async (client, payload: LoginPayload): Promise<AuthSession> => {
    return parseResponse(authSessionSchema, await client.post("/auth/login", payload));
  }),

  register: createOperation(async (client, payload: RegisterPayload): Promise<AuthSession> => {
    return parseResponse(authSessionSchema, await client.post("/auth/register", payload));
  }),
};

export default AuthService;
