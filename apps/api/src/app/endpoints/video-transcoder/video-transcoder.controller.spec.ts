import { NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { VideoType } from "../../../services/queues/video-transcoder/enums/video-type.enum";
import { VideoService } from "../../../services/video/video.service";
import { VideoTranscoderController } from "./video-transcoder.controller";

describe("VideoTranscoderController", () => {
  let controller: VideoTranscoderController;
  let stateMock: jest.Mocked<VideoService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [VideoTranscoderController],
      providers: [
        {
          provide: VideoService,
          useValue: {
            getProgress: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<VideoTranscoderController>(VideoTranscoderController);
    stateMock = module.get(VideoService) as jest.Mocked<VideoService>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("getProgress", () => {
    describe("should return the progress", () => {
      it("if type is episode and progress is found", async () => {
        const progressData = { id: "progress-1", episodeId: "vid-1", progressPercentage: 50 };
        (stateMock.getProgress as jest.Mock).mockResolvedValue(progressData);

        const result = await controller.getProgress("vid-1", VideoType.EPISODE);

        expect(stateMock.getProgress).toHaveBeenCalledWith("vid-1", VideoType.EPISODE);
        expect(result).toEqual(progressData);
      });

      it("if type is movie", async () => {
        const progressData = { id: "progress-2", titleId: "vid-1", progressPercentage: 80 };
        (stateMock.getProgress as jest.Mock).mockResolvedValue(progressData);

        const result = await controller.getProgress("vid-1", VideoType.MOVIE);

        expect(stateMock.getProgress).toHaveBeenCalledWith("vid-1", VideoType.MOVIE);
        expect(result).toEqual(progressData);
      });
    });

    describe("should throw NotFoundException", () => {
      it("if type is episode and progress is not found", async () => {
        (stateMock.getProgress as jest.Mock).mockResolvedValue(null);

        const action = controller.getProgress("vid-1", VideoType.EPISODE);

        await expect(action).rejects.toThrow(NotFoundException);
      });
    });
  });
});
