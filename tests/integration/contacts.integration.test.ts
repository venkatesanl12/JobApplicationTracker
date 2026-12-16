import { afterEach, describe, expect, it } from "vitest";
import {
  DELETE as deleteContact,
  POST as createContact,
} from "@/app/api/applications/[id]/contacts/route";
import { GET as getWorkspace } from "@/app/api/workspace/route";
import type { ApplicationDTO } from "@/lib/types";
import { cleanupTestApplication, createTestApplication, jsonReq, routeParams } from "./helpers";

describe("Contacts — Functional Integration", () => {
  let appId: number | null = null;

  afterEach(async () => {
    await cleanupTestApplication(appId);
    appId = null;
  });

  it("adds a contact, logs a note activity on the application, and deletes the contact", async () => {
    const app = await createTestApplication();
    appId = app.id;

    const createRes = await createContact(
      jsonReq(`http://localhost/api/applications/${app.id}/contacts`, "POST", {
        name: "Maya Lin",
        role: "Senior Technical Recruiter",
        email: "maya.lin@example.com",
        linkedinUrl: "https://linkedin.com/in/mayalin",
        notes: "Reached out via referral",
      }),
      routeParams(app.id)
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()).contact;
    expect(created.name).toBe("Maya Lin");
    expect(created.role).toBe("Senior Technical Recruiter");

    // Verify contact & automatic activity log in workspace
    const ws = (await (await getWorkspace()).json()) as { applications: ApplicationDTO[] };
    const stored = ws.applications.find((a) => a.id === app.id);
    expect(stored?.contacts).toHaveLength(1);
    expect(stored?.contacts[0].email).toBe("maya.lin@example.com");
    expect(
      stored?.activities.some((act) =>
        act.message.includes("Added contact Maya Lin (Senior Technical Recruiter)")
      )
    ).toBe(true);

    // Delete contact
    const delRes = await deleteContact(
      new Request(
        `http://localhost/api/applications/${app.id}/contacts?contactId=${created.id}`,
        { method: "DELETE" }
      ),
      routeParams(app.id)
    );
    expect(delRes.status).toBe(200);

    const wsAfter = (await (await getWorkspace()).json()) as { applications: ApplicationDTO[] };
    const storedAfter = wsAfter.applications.find((a) => a.id === app.id);
    expect(storedAfter?.contacts).toHaveLength(0);
  });

  it("rejects empty contact name and invalid application IDs with 400", async () => {
    const app = await createTestApplication();
    appId = app.id;

    const emptyName = await createContact(
      jsonReq(`http://localhost/api/applications/${app.id}/contacts`, "POST", { name: "   " }),
      routeParams(app.id)
    );
    expect(emptyName.status).toBe(400);

    const badAppId = await createContact(
      jsonReq("http://localhost/api/applications/abc/contacts", "POST", { name: "Valid" }),
      routeParams("abc")
    );
    expect(badAppId.status).toBe(400);
  });
});
