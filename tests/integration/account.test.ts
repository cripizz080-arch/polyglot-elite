import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db, newUser, resetLearnerData, s } from "./helpers";
import { deleteAccount, exportUserData } from "@/server/services/account";
import { enroll, startLesson } from "@/server/services/learning";
import { getKnowledgeMap } from "@/server/services/knowledge";
import { updateProfile } from "@/server/services/profile";

describe("GDPR: export and erasure", () => {
  beforeEach(resetLearnerData);

  it("exports the learner's data without the password hash", async () => {
    const user = await newUser("Ada");
    await enroll(db(), user, "de");
    const data = await exportUserData(db(), user.id);
    expect(data?.profile.email).toBe(user.email);
    expect(JSON.stringify(data)).not.toContain(user.passwordHash);
    expect(data?.enrollments.map((e) => e.languageCode)).toEqual(["de"]);
  });

  it("deletes the account and every related row only with the right password", async () => {
    const user = await newUser();
    await enroll(db(), user, "ru");
    await expect(deleteAccount(db(), user.id, "wrong-password")).rejects.toThrow();
    await deleteAccount(db(), user.id, "password123");
    expect(await db().select().from(s.users).where(eq(s.users.id, user.id))).toHaveLength(0);
    expect(await db().select().from(s.enrollments).where(eq(s.enrollments.userId, user.id))).toHaveLength(0);
    expect(await db().select().from(s.sessions).where(eq(s.sessions.userId, user.id))).toHaveLength(0);
  });

  it("records, exports and withdraws microphone consent", async () => {
    const user = await newUser();
    const consentAt = async () => (await db().select().from(s.users).where(eq(s.users.id, user.id)))[0]!.voiceConsentAt;
    expect(await consentAt()).toBeNull();
    await updateProfile(db(), user.id, { voiceConsent: true });
    expect(await consentAt()).toBeInstanceOf(Date);
    expect((await exportUserData(db(), user.id))?.profile.voiceConsentAt).toBeInstanceOf(Date);
    await updateProfile(db(), user.id, { voiceConsent: false });
    expect(await consentAt()).toBeNull();
  });
});

describe("knowledge map", () => {
  beforeEach(resetLearnerData);

  it("lists only the course's own topics, with prerequisites, and marks opened lessons as introduced", async () => {
    const user = await newUser();
    await enroll(db(), user, "ru");
    const before = await getKnowledgeMap(db(), user.id, "ru");
    expect(before.nodes.length).toBeGreaterThan(5);
    expect(before.nodes.every((n) => n.lessonId.startsWith("ru."))).toBe(true);
    expect(before.nodes.every((n) => n.state === "not_started")).toBe(true);
    const first = before.nodes[0]!;
    await startLesson(db(), user, first.lessonId);
    const after = await getKnowledgeMap(db(), user.id, "ru");
    expect(after.nodes.find((n) => n.topic === first.topic)?.state).toBe("introduced");
  });
});
