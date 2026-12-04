import { NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { ReportRepository } from "../../repositories/report.repository";
import { ReportService } from "./report.service";

describe("ReportService", () => {
  let service: ReportService;
  let reports: { commentExists: jest.Mock; upsert: jest.Mock };

  beforeEach(async () => {
    reports = { commentExists: jest.fn().mockResolvedValue(true), upsert: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [ReportService, { provide: ReportRepository, useValue: reports }],
    }).compile();

    service = moduleRef.get(ReportService);
  });

  it("files the report for a comment that exists", async () => {
    await service.submit("c-1", "u-1", "spam");

    expect(reports.upsert).toHaveBeenCalledWith("c-1", "u-1", "spam");
  });

  it("answers 404 for a comment that is gone, without writing anything", async () => {
    reports.commentExists.mockResolvedValue(false);

    await expect(service.submit("c-1", "u-1")).rejects.toThrow(NotFoundException);
    expect(reports.upsert).not.toHaveBeenCalled();
  });
});
