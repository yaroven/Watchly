import { createOperation } from "@shared/api/client";
import parseResponse from "@shared/api/client/parseResponse";
import { pageSchema } from "@shared/api/response-schemas";
import { GetAllUsersDto, UpdateUserRoleDto, User, userSchema } from "../schemas/user";

const prefix = "users";

const userPageSchema = pageSchema(userSchema);

const UserService = {
  getAll: createOperation(
    async (
      client,
      { page = 1, limit = 20, searchString = "", role }: GetAllUsersDto = {},
    ): Promise<{
      items: User[];
      totalCount: number;
    }> => {
      const filter: string[] = [];
      if (searchString) filter.push(`email:like:${searchString}`);
      if (role) filter.push(`role:eq:${role}`);

      return parseResponse(
        userPageSchema,
        await client.get(`/${prefix}`, {
          params: { page, limit, filter: filter.length ? filter : undefined },
          paramsSerializer: { indexes: null },
        }),
      );
    },
  ),

  getById: createOperation(async (client, id: string): Promise<User> => {
    return parseResponse(userSchema, await client.get(`/${prefix}/${id}`));
  }),

  updateRole: createOperation(async (client, id: string, data: UpdateUserRoleDto): Promise<User> => {
    return parseResponse(userSchema, await client.patch(`/${prefix}/${id}/role`, data));
  }),
};

export default UserService;
