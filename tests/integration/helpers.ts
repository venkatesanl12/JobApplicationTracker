import type { APIRequestContext } from "@playwright/test";

export async function createTestApplication(
  request: APIRequestContext,
  overrides: Record<string, unknown> = {}
): Promise<{ id: number; company: string; role: string; stageId: string; appliedAt: string | null }> {
  const company = `IntTest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const res = await request.post("/api/applications", {
    data: {
      company,
      role: "Integration Test Engineer",
      stageId: "wishlist",
      workMode: "remote",
      priority: "medium",
      ...overrides,
    },
  });
  if (res.status() !== 201) {
    throw new Error(`Failed to create test application: ${res.status()} ${await res.text()}`);
  }
  const data = await res.json();
  return data.application;
}

export async function cleanupTestApplication(request: APIRequestContext, id: number | null) {
  if (!id) return;
  await request.delete(`/api/applications/${id}`);
}
