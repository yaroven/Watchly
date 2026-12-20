import { JwtConfigName } from "@config/jwt.config";
import { UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Test, TestingModule } from "@nestjs/testing";
import type { Request, Response } from "express";
import { AuthEndpointService } from "./auth-endpoint.service";
import { AuthController } from "./auth.controller";

describe("AuthController", () => {
  let controller: AuthController;
  let authServiceMock: jest.Mocked<AuthEndpointService>;
  let res: jest.Mocked<Response>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthEndpointService,
          useValue: {
            login: jest.fn(),
            register: jest.fn(),
            refreshTokens: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) =>
              key === JwtConfigName ? { refreshExpiresIn: "30d" } : undefined,
            ),
          },
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authServiceMock = module.get(AuthEndpointService) as jest.Mocked<AuthEndpointService>;
    res = { cookie: jest.fn(), clearCookie: jest.fn() } as unknown as jest.Mocked<Response>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("login", () => {
    const body = { email: "user@example.com", password: "correct-password" };

    describe("should set the refresh token as an httpOnly cookie scoped to the refresh route", () => {
      it("when login succeeds", async () => {
        (authServiceMock.login as jest.Mock).mockResolvedValue({
          accessToken: "access-token",
          refreshToken: "refresh-token",
          userId: "user-1",
          role: "USER",
        });

        await controller.login(body, res);

        expect(res.cookie).toHaveBeenCalledWith(
          "refreshToken",
          "refresh-token",
          expect.objectContaining({
            httpOnly: true,
            sameSite: "strict",
            path: "/",
            maxAge: expect.any(Number),
          }),
        );
      });
    });

    describe("should return the access token, userId, and role — never the refresh token", () => {
      it("when login succeeds", async () => {
        (authServiceMock.login as jest.Mock).mockResolvedValue({
          accessToken: "access-token",
          refreshToken: "refresh-token",
          userId: "user-1",
          role: "USER",
        });

        const result = await controller.login(body, res);

        expect(result).toEqual({ accessToken: "access-token", userId: "user-1", role: "USER" });
      });
    });
  });

  describe("register", () => {
    const body = { email: "new@example.com", password: "new-password" };

    describe("should sign the new user straight in — set the refresh cookie and return the access token", () => {
      it("when registration succeeds", async () => {
        (authServiceMock.register as jest.Mock).mockResolvedValue({
          accessToken: "access-token",
          refreshToken: "refresh-token",
          userId: "user-1",
          role: "USER",
        });

        const result = await controller.register(body, res);

        expect(authServiceMock.register).toHaveBeenCalledWith(body);
        expect(res.cookie).toHaveBeenCalledWith(
          "refreshToken",
          "refresh-token",
          expect.objectContaining({ httpOnly: true, path: "/" }),
        );
        expect(result).toEqual({ accessToken: "access-token", userId: "user-1", role: "USER" });
      });
    });
  });

  describe("refresh", () => {
    describe("should throw UnauthorizedException", () => {
      it("if the refresh cookie is missing", async () => {
        const req = { cookies: {} } as unknown as Request;

        await expect(controller.refresh(req, res)).rejects.toThrow(UnauthorizedException);
        expect(authServiceMock.refreshTokens).not.toHaveBeenCalled();
      });
    });

    describe("should rotate the cookie and return the new access token", () => {
      it("if the refresh cookie is present", async () => {
        const req = { cookies: { refreshToken: "old-refresh-token" } } as unknown as Request;
        (authServiceMock.refreshTokens as jest.Mock).mockResolvedValue({
          accessToken: "new-access-token",
          refreshToken: "new-refresh-token",
          userId: "user-1",
          role: "USER",
        });

        const result = await controller.refresh(req, res);

        expect(authServiceMock.refreshTokens).toHaveBeenCalledWith("old-refresh-token");
        expect(res.cookie).toHaveBeenCalledWith(
          "refreshToken",
          "new-refresh-token",
          expect.objectContaining({ httpOnly: true, path: "/" }),
        );
        expect(result).toEqual({
          accessToken: "new-access-token",
          userId: "user-1",
          role: "USER",
        });
      });
    });
  });

  describe("logout", () => {
    describe("should drop the refresh cookie with the attributes it was set with", () => {
      it("without needing a session", async () => {
        (authServiceMock.login as jest.Mock).mockResolvedValue({
          accessToken: "access-token",
          refreshToken: "refresh-token",
          userId: "user-1",
          role: "USER",
        });
        await controller.login({ email: "user@example.com", password: "correct-password" }, res);
        const { maxAge, ...setWith } = (res.cookie as jest.Mock).mock.calls[0][2];

        controller.logout(res);

        expect(maxAge).toEqual(expect.any(Number));
        expect(res.clearCookie).toHaveBeenCalledWith("refreshToken", setWith);
      });
    });
  });
});
