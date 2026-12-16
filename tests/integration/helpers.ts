import { POST as createApplication } from "@/app/api/applications/route";
import { DELETE as deleteApplication } from "@/app/api/applications/[id]/route";

export function jsonReq(url: string, method: string, body?: unknown): Request {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

export function routeParams(id: string | number) {
  return { params: Promise.resolve({ id: String(id) }) };
}

export async function createTestApplication(
  overrides: Record<string, unknown> = {}
): Promise<{ id: number; company: string; role: string; stageId: string; appliedAt: string | null }> {
  const company = `IntTest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const res = await createApplication(
    jsonReq("http://localhost/api/applications", "POST", {
      company,
      role: "Integration Test Engineer",
      stageId: "wishlist",
      workMode: "remote",
      priority: "medium",
      ...overrides,
    })
  );
  if (res.status !== 201) {
    throw new Error(`Failed to create test application: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return data.application;
}

export async function cleanupTestApplication(id: number | null) {
  if (!id) return;
  await deleteApplication(
    new Request(`http://localhost/api/applications/${id}`, { method: "DELETE" }),
    routeParams(id)
  );
}
