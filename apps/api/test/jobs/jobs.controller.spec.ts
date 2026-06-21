import { describe, it, expect, vi } from "vitest";
import { BadRequestException } from "@nestjs/common";
import { JobsController } from "@api/jobs/jobs.controller";
import type { JobsService } from "@api/jobs/jobs.service";

function controller(enqueue = vi.fn().mockResolvedValue({ jobId: "1" })) {
  const jobs = { enqueue } as unknown as JobsService;
  return { ctrl: new JobsController(jobs), enqueue };
}

describe("JobsController.create", () => {
  it("enqueues a valid http(s) url", async () => {
    const { ctrl, enqueue } = controller();
    const res = await ctrl.create({ url: "https://store.com/products/x" });
    expect(res).toEqual({ jobId: "1" });
    expect(enqueue).toHaveBeenCalledWith("https://store.com/products/x");
  });

  it("rejects a missing or non-http url", async () => {
    const { ctrl } = controller();
    await expect(ctrl.create({ url: "" })).rejects.toBeInstanceOf(BadRequestException);
    await expect(ctrl.create({ url: "ftp://x" })).rejects.toBeInstanceOf(BadRequestException);
  });
});
