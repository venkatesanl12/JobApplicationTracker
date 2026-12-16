import { expect, test } from "@playwright/test";
import type { ApplicationDTO } from "../../src/lib/types";
import { cleanupTestApplication, createTestApplication } from "./helpers";

test.describe("Contacts — Functional Integration", () => {
  let appId: number | null = null;

  test.afterEach(async ({ request }) => {
    await cleanupTestApplication(request, appId);
    appId = null;
  });

  test("adds a contact, logs a note activity on the application, and deletes the contact", async ({
    request,
  }) => {
    const app = await createTestApplication(request);
    appId = app.id;

    const createRes = await request.post(`/api/applications/${app.id}/contacts`, {
      data: {
        name: "Maya Lin",
        role: "Senior Technical Recruiter",
        email: "maya.lin@example.com",
        linkedinUrl: "https://linkedin.com/in/mayalin",
        notes: "Reached out via referral",
      },
    });
    expect(createRes.status()).toBe(201);
    const created = (await createRes.json()).contact;
    expect(created.name).toBe("Maya Lin");
    expect(created.role).toBe("Senior Technical Recruiter");

    const ws = (await (await request.get("/api/workspace")).json()) as {
      applications: ApplicationDTO[];
    };
    const stored = ws.applications.find((a) => a.id === app.id);
    expect(stored?.contacts).toHaveLength(1);
    expect(stored?.contacts[0].email).toBe("maya.lin@example.com");
    expect(
      stored?.activities.some((act) =>
        act.message.includes("Added contact Maya Lin (Senior Technical Recruiter)")
      )
    ).toBe(true);

    const delRes = await request.delete(
      `/api/applications/${app.id}/contacts?contactId=${created.id}`
    );
    expect(delRes.status()).toBe(200);

    const wsAfter = (await (await request.get("/api/workspace")).json()) as {
      applications: ApplicationDTO[];
    };
    const storedAfter = wsAfter.applications.find((a) => a.id === app.id);
    expect(storedAfter?.contacts).toHaveLength(0);
  });

  test("rejects empty contact name and invalid application IDs with 400", async ({ request }) => {
    const app = await createTestApplication(request);
    appId = app.id;

    const emptyName = await request.post(`/api/applications/${app.id}/contacts`, {
      data: { name: "   " },
    });
    expect(emptyName.status()).toBe(400);

    const badAppId = await request.post("/api/applications/abc/contacts", {
      data: { name: "Valid" },
    });
    expect(badAppId.status()).toBe(400);
  });
});
