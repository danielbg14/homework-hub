import { beforeEach, describe, expect, it, vi } from "vitest";

const { isAdminRequest, findMany, create, update, remove } = vi.hoisted(() => ({
  isAdminRequest: vi.fn(),
  findMany: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@/lib/admin", () => ({
  isAdminRequest,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    homework: {
      findMany,
      create,
      update,
      delete: remove,
    },
  },
}));

import { GET, POST } from "@/app/api/homeworks/route";
import { DELETE, PATCH } from "@/app/api/homeworks/[id]/route";

const trustedOrigin = "http://localhost:3000";

function jsonRequest(
  url: string,
  init: {
    method: string;
    body?: unknown;
    origin?: string | null;
  }
) {
  const headers = new Headers({ "Content-Type": "application/json" });

  if (init.origin) {
    headers.set("origin", init.origin);
  }

  return new Request(url, {
    method: init.method,
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
}

describe("homeworks API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.BETTER_AUTH_URL = trustedOrigin;
    isAdminRequest.mockResolvedValue(false);
    findMany.mockResolvedValue([]);
  });

  it("excludes archived homeworks for public GET", async () => {
    findMany.mockResolvedValue([{ id: "1", archivedAt: null }]);

    const response = await GET(new Request(`${trustedOrigin}/api/homeworks`));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { archivedAt: null },
      })
    );
    expect(body).toEqual([{ id: "1", archivedAt: null }]);
  });

  it("includes archived homeworks for authorized admin scope", async () => {
    isAdminRequest.mockResolvedValue(true);
    findMany.mockResolvedValue([
      { id: "1", archivedAt: null },
      { id: "2", archivedAt: "2026-01-01T00:00:00.000Z" },
    ]);

    const response = await GET(
      new Request(`${trustedOrigin}/api/homeworks?scope=admin`)
    );

    expect(response.status).toBe(200);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: undefined,
      })
    );
    expect(isAdminRequest).toHaveBeenCalled();
  });

  it("ignores admin scope for unauthorized GET", async () => {
    isAdminRequest.mockResolvedValue(false);

    await GET(new Request(`${trustedOrigin}/api/homeworks?scope=admin`));

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { archivedAt: null },
      })
    );
  });

  it("rejects mutating requests from a bad origin", async () => {
    const post = await POST(
      jsonRequest(`${trustedOrigin}/api/homeworks`, {
        method: "POST",
        origin: "https://evil.example",
        body: {
          title: "Тест",
          content: "Съдържание",
          subjectId: "subject-1",
          dueAt: "2026-07-15T12:30",
        },
      })
    );
    const patch = await PATCH(
      jsonRequest(`${trustedOrigin}/api/homeworks/hw-1`, {
        method: "PATCH",
        origin: "https://evil.example",
        body: { archived: true },
      }),
      { params: Promise.resolve({ id: "hw-1" }) }
    );
    const del = await DELETE(
      jsonRequest(`${trustedOrigin}/api/homeworks/hw-1`, {
        method: "DELETE",
        origin: "https://evil.example",
      }),
      { params: Promise.resolve({ id: "hw-1" }) }
    );

    expect(post.status).toBe(403);
    expect(patch.status).toBe(403);
    expect(del.status).toBe(403);
    expect(create).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("rejects mutating requests when the caller is not admin", async () => {
    isAdminRequest.mockResolvedValue(false);

    const post = await POST(
      jsonRequest(`${trustedOrigin}/api/homeworks`, {
        method: "POST",
        origin: trustedOrigin,
        body: {
          title: "Тест",
          content: "Съдържание",
          subjectId: "subject-1",
          dueAt: "2026-07-15T12:30",
        },
      })
    );
    const patch = await PATCH(
      jsonRequest(`${trustedOrigin}/api/homeworks/hw-1`, {
        method: "PATCH",
        origin: trustedOrigin,
        body: { archived: true },
      }),
      { params: Promise.resolve({ id: "hw-1" }) }
    );
    const del = await DELETE(
      jsonRequest(`${trustedOrigin}/api/homeworks/hw-1`, {
        method: "DELETE",
        origin: trustedOrigin,
      }),
      { params: Promise.resolve({ id: "hw-1" }) }
    );

    expect(post.status).toBe(401);
    expect(patch.status).toBe(401);
    expect(del.status).toBe(401);
  });
});
