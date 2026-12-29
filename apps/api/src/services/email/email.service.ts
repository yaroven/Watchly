import { Filter, PageQuery, Sorting } from "@common/pagination/pagination.types";
import { Logged } from "@decorators/logged.decorator";
import { Email } from "@models/email.model";
import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { EmailOutboxRepository } from "@repositories/email-outbox.repository";
import { EmailScheduler } from "@services/queues/email/email.scheduler";
import { EMAIL_POLICIES } from "./email-policy.const";

@Injectable()
export class EmailService {
  constructor(
    private readonly outbox: EmailOutboxRepository,
    private readonly scheduler: EmailScheduler,
  ) {}

  @Logged()
  findAll(
    query: PageQuery,
    sort?: Sorting,
    filters?: Filter[],
  ): Promise<{ items: Email[]; totalCount: number }> {
    return this.outbox.findAll(query, sort, filters);
  }

  @Logged()
  async retry(id: string): Promise<void> {
    const email = await this.outbox.findOne(id);
    if (!email) throw new NotFoundException(`Email with id ${id} not found`);

    const expiresAt = new Date(Date.now() + EMAIL_POLICIES[email.type].sendWithinMs);
    const requeued = await this.outbox.requeueFailed(id, expiresAt);
    if (!requeued) throw new ConflictException("Only a failed email can be retried");

    await this.scheduler.schedule(email);
  }
}
