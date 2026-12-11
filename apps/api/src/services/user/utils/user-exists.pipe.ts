import { Injectable, NotFoundException, PipeTransform } from "@nestjs/common";
import { UserService } from "../user.service";

@Injectable()
export class UserExistsPipe implements PipeTransform<string, Promise<string>> {
  constructor(private readonly userService: UserService) {}

  async transform(id: string): Promise<string> {
    if (!(await this.userService.exists(id))) {
      throw new NotFoundException(`User with id ${id} not found`);
    }
    return id;
  }
}
