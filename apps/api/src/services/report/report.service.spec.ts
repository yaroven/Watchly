import { Test } from "@nestjs/testing";
import { ReportRepository } from "@repositories/report.repository";
import { ReportService } from "./report.service";

describe("ReportService", () => {
  let service: ReportService;
  let reports: { upsert: jest.Mock };

  beforeEach(async () => {
    reports = { upsert: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [ReportService, { provide: ReportRepository, useValue: reports }],
    }).compile();

    service = moduleRef.get(ReportService);
  });

  it("files the report through the repository", async () => {
    await service.submit("c-1", "u-1", "spam");

    expect(reports.upsert).toHaveBeenCalledWith("c-1", "u-1", "spam");
  });
});
