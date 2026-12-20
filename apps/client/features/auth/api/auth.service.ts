import Role from "@/types/role";
import { createOperation } from "@shared/api/client";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
}

export interface AuthSession {
  accessToken: string;
  userId: string;
  role: Role;
}

const AuthService = {
  login: createOperation(async (client, payload: LoginPayload): Promise<AuthSession> => {
    const { data } = await client.post<AuthSession>("/auth/login", payload);
    return data;
  }),

  register: createOperation(async (client, payload: RegisterPayload): Promise<AuthSession> => {
    const { data } = await client.post<AuthSession>("/auth/register", payload);
    return data;
  }),
};

export default AuthService;
