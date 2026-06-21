import { describe, it, expect, vi } from "vitest";
import { BadRequestException } from "@nestjs/common";
import { PageClonesController } from "@api/page-clones/page-clones.controller";
import type { PageCloneService } from "@api/page-clones/page-clone.service";

function controller(enqueue = vi.fn().mockResolvedValue({ id: "1" })) {
  const svc = { enqueue } as unknown as PageCloneService;
  const repo = {} as any;
  const converter = {} as any;
  return { ctrl: new PageClonesController(svc, repo, converter), enqueue };
}

describe("PageClonesController.create", () => {
  it("enqueues a valid http(s) url", async () => {
    const { ctrl, enqueue } = controller();
    const res = await ctrl.create({ url: "https://store.com/products/x" });
    expect(res).toEqual({ id: "1" });
    expect(enqueue).toHaveBeenCalledWith("https://store.com/products/x");
  });

  it("rejects a missing or non-http url", async () => {
    const { ctrl } = controller();
    await expect(ctrl.create({ url: "" })).rejects.toBeInstanceOf(BadRequestException);
    await expect(ctrl.create({ url: "ftp://x" })).rejects.toBeInstanceOf(BadRequestException);
  });
});
