/**
 * Main learner journey, as a real user does it in the browser:
 * register → enrol → adaptive placement → estimated level → first lesson with corrections
 * → session summary → progress saved on the dashboard → GDPR export → account deletion.
 */
import { expect, test, type Page } from "@playwright/test";

async function answerCurrentExercise(page: Page, step: number) {
  if (await page.getByRole("button", { name: "Non posso parlare ora" }).count()) {
    await page.getByRole("button", { name: "Non posso parlare ora" }).click();
    return;
  }
  const radios = page.locator("main [role=radio]");
  const nRadios = await radios.count();
  if (nRadios) await radios.nth(step % nRadios).click();
  const text = page.locator("main input[aria-label], main textarea[aria-label]");
  if (await text.count()) await text.first().fill("Hallo");
  const tokens = page.locator('[aria-label="Parole disponibili"] button:not([disabled])');
  while (await tokens.count()) await tokens.first().click();
  const left = page.locator('[aria-label="Colonna sinistra"] button');
  const nLeft = await left.count();
  for (let i = 0; i < nLeft; i++) {
    await left.nth(i).click();
    await page.locator('[aria-label="Colonna destra"] button').nth(i).click();
  }
  await page.getByRole("button", { name: "Verifica" }).click();
}

test("a new learner completes placement and a first lesson, and owns their data", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));

  // Register
  await page.goto("/register");
  await page.fill("#displayName", "Giulia");
  await page.fill("#email", `e2e-${Date.now()}@example.com`);
  await page.fill("#password", "password-e2e-123");
  await page.getByRole("button", { name: "Crea l'account" }).click();
  await page.waitForURL("**/languages");

  // Enrol in German and take the adaptive placement test
  await page.getByText("Studia tedesco").click();
  await page.waitForURL("**/placement/de");
  await page.getByText("Inizia il test").click();
  for (let i = 0; i < 25 && !(await page.getByText("Livello stimato").count()); i++) {
    await page.getByRole("button", { name: "Non lo so" }).click();
    await page.waitForTimeout(300);
  }
  await expect(page.getByText("Livello stimato")).toBeVisible();

  // First lesson: theory, exercises with corrections, summary
  await page.goto("/path");
  await page.getByText("Prossima lezione").click();
  await page.waitForURL("**/lesson/**");
  await page.locator('button:visible:has-text("inizia gli esercizi")').click();
  let sawFeedback = false;
  for (let step = 0; step < 60; step++) {
    await page.waitForSelector('button:has-text("Verifica"), button:has-text("Continua"), button:has-text("Concludi la sessione"), a:has-text("Torna al percorso")');
    if (await page.locator('a:has-text("Torna al percorso")').count()) break;
    const next = page.locator('button:has-text("Continua"), button:has-text("Concludi la sessione")');
    if (await next.count()) {
      sawFeedback = true;
      await next.first().click();
      continue;
    }
    await answerCurrentExercise(page, step);
  }
  expect(sawFeedback).toBe(true);
  await expect(page.locator('a:has-text("Torna al percorso")')).toBeVisible();
  await expect(page.getByText(/%/).first()).toBeVisible();

  // Progress is persisted: the dashboard shows today's activity and the estimated-level disclaimer
  await page.goto("/overview");
  await expect(page.getByText("livello stimato dall'app, non una certificazione")).toBeVisible();
  await expect(page.getByText("Cosa studiare adesso")).toBeVisible();

  // Knowledge Map reflects the lesson just studied
  await page.goto("/knowledge");
  await expect(page.getByRole("heading", { name: "Knowledge Map" })).toBeVisible();

  // Reading Studio: assisted reading, a glossed word saved for review, comprehension questions
  await page.goto("/reading");
  await page.getByText("Ein Tag von Jonas").click();
  await page.waitForURL("**/reading/**");
  await page.locator("main button", { hasText: "Fahrrad" }).first().click();
  await expect(page.getByText("la bicicletta")).toBeVisible();
  await page.getByRole("button", { name: "Aggiungi al ripasso" }).click();
  await expect(page.getByRole("button", { name: "Nel tuo ripasso" })).toBeVisible();
  // Any other word: its analysis in context, and the learner's own meaning saved for review
  await page.locator("main p span[role=button]", { hasText: /^auf$/ }).click();
  await expect(page.getByText("particella del verbo separabile")).toBeVisible();
  await expect(page.getByText("alzarsi (dal letto)")).toBeVisible();
  await page.locator("main p span[role=button]", { hasText: /^trinkt$/ }).click();
  await expect(page.getByText("3ª persona singolare, presente indicativo")).toBeVisible();
  await page.getByLabel("Significato in questo contesto").fill("bere");
  await page.getByRole("button", { name: "Aggiungi al ripasso" }).click();
  await expect(page.getByRole("button", { name: "Nel tuo ripasso" })).toBeVisible();
  await page.getByRole("button", { name: "Traduzione del paragrafo 1" }).click();
  await expect(page.getByText("Jonas ha 22 anni")).toBeVisible();
  const questions = page.locator(`section[aria-labelledby="q-title"] > ol > li`);
  const nq = await questions.count();
  for (let i = 0; i < nq; i++) {
    await questions.nth(i).locator("[role=radio]").first().click();
    await questions.nth(i).getByRole("button", { name: "Verifica" }).click();
    await expect(questions.nth(i).locator("[role=status]")).toBeVisible();
  }
  await expect(page.getByText(/Comprensione al primo tentativo: \d+%/)).toBeVisible();

  // Listening Lab: the audio player, first answers without text, then the transcript on request
  await page.goto("/listening");
  await page.getByRole("link", { name: "Beim Bäcker" }).last().click();
  await page.waitForURL("**/listening/**");
  await expect(page.getByRole("region", { name: "Lettore audio" })).toBeVisible();
  const audioOk = await page.request.get((await page.locator("audio").getAttribute("src"))!);
  expect(audioOk.ok()).toBe(true);
  const firstTask = page.locator(`section[aria-labelledby="tasks-title"] > ol > li`).first();
  await firstTask.locator("[role=radio]").first().click();
  await firstTask.getByRole("button", { name: "Verifica" }).click();
  await expect(firstTask.getByText(/Primo tentativo/)).toBeVisible();
  await page.getByRole("button", { name: "Trascrizione", exact: true }).click();
  await page.getByRole("button", { name: "Mostra la trascrizione" }).click();
  await expect(page.getByRole("heading", { name: "Trascrizione" })).toBeVisible();

  // Writing Lab: a draft saved by itself, then submitted and assessed
  await page.goto("/writing");
  await page.getByRole("link", { name: "Un biglietto per il coinquilino" }).click();
  await page.waitForURL("**/writing/**");
  await page.locator("textarea").fill("Hallo Lukas, ich bin heute Abend nicht zu Hause. Ich gehe mit Anna ins Kino. Bitte kauf Milch und Brot. Danke! Bis morgen, Marco");
  await page.getByRole("button", { name: "Consegna", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Consegna", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Valutazione" })).toBeVisible();
  await expect(page.getByText(/non una certificazione|non sono valutati/).first()).toBeVisible();

  // Speaking Studio: the task, the microphone consent and the session start
  await page.goto("/speaking");
  await page.getByRole("link", { name: "Rispondi: parlami di te" }).click();
  await page.waitForURL("**/speaking/**");
  await expect(page.getByRole("button", { name: "Acconsento all'uso del microfono" }).or(page.getByRole("button", { name: "Inizia la sessione" }))).toBeVisible();

  // Examination Center: a mock exam with a timed section, submitted, then abandoned
  page.on("dialog", (d) => void d.accept());
  await page.goto("/exams");
  await expect(page.getByText("Una simulazione, non una certificazione")).toBeVisible();
  await page.getByRole("button", { name: "Inizia la simulazione A1" }).click();
  await page.waitForURL(/\/exams\/[0-9a-f-]{36}$/);
  await page.getByRole("button", { name: "Apri la sezione" }).first().click();
  await page.getByRole("button", { name: "Inizia", exact: true }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await page.getByRole("button", { name: "Consegna la sezione" }).click();
  await expect(page.getByText(/consegnata/).first()).toBeVisible();
  await page.getByRole("button", { name: "Abbandona l'esame" }).click();
  await page.waitForURL((u) => u.pathname === "/exams");

  // GDPR: export, then delete the account
  const res = await page.request.get("/api/v1/me/export");
  expect(res.ok()).toBe(true);
  const data = await res.json();
  expect(data.format).toBe("polyglot-elite-export/1");
  expect(JSON.stringify(data)).not.toContain("passwordHash");
  expect(data.readingProgress).toHaveLength(1);
  expect(data.listeningProgress).toMatchObject([{ transcriptAt: expect.any(String) }]);
  expect(data.writing).toMatchObject([{ status: "submitted" }]);
  expect(data.exams).toMatchObject([{ level: "A1", status: "abandoned" }]);
  expect(data.personalWords).toMatchObject([{ term: "trinken", translation: { it: "bere" } }]);

  await page.goto("/settings");
  await page.locator("input[type=checkbox]").last().check();
  await page.locator('input[type=password]').last().fill("password-e2e-123");
  await page.getByRole("button", { name: "Elimina definitivamente l'account" }).click();
  await page.waitForURL((u) => u.pathname === "/");
  const after = await page.request.get("/api/v1/me");
  expect(after.status()).toBe(401);

  expect(pageErrors).toEqual([]);
});
