import { expect, type Page, test } from "@playwright/test";
import { KINDS } from "../../src/engine/kinds.ts";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, signIn, signUp } from "./helpers";

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});

/** The browser's day, some weeks back. */
const ago = (weeks: number) => new Date(Date.now() - weeks * 604800_000).toLocaleDateString("en-CA");
const ahead = (weeks: number) => ago(-weeks);
const FLAT = [41, 47, 38, 44, 49, 40, 46, 43, 51, 45, 48];

async function addChild(page: Page, name: string) {
  await page.goto("/app/children/new");
  await page.getByLabel("First name or nickname").fill(name);
  await page.getByRole("button", { name: "Add child" }).click();
  await page.waitForURL(/children\/(?!new)/);
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
}
async function setGoal(page: Page, o: { kind?: string; start?: string; from: string; goal: string; to: string }) {
  const form = page.locator(".set-goal");
  if (o.kind) await form.getByRole("radio", { name: o.kind }).check();
  if (o.start) await form.getByLabel("First score").fill(o.start);
  await form.getByLabel("Day of the first check").fill(o.from);
  await form.getByLabel("Goal", { exact: true }).fill(o.goal);
  await form.getByLabel("Goal date").fill(o.to);
}
async function bringIn(page: Page, text: string) {
  await page.goto("/app/import");
  await page.getByLabel("Or paste cells from your spreadsheet").fill(text);
  await page.getByRole("button", { name: "Check the sheet" }).click();
}
function watch(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  return errors;
}

test("a tutor's term: child, goal, scores, answer, change, letter", async ({ page }) => {
  const errors = watch(page);
  await signUp(page);
  await expect(page.getByRole("heading", { name: "Start with one child" })).toBeVisible();
  await page.getByRole("link", { name: "Add your first child" }).click();
  await page.getByLabel("First name or nickname").fill("Wren");
  await page.getByRole("button", { name: "Add child" }).click();
  await expect(page.getByRole("heading", { name: "Wren", level: 1 })).toBeVisible();

  await setGoal(page, { start: "41", from: ago(11), goal: "82", to: ahead(12) });
  await expect(page.getByText("That needs about 1.8 more each week for 23 weeks.")).toBeVisible();
  await page.getByRole("button", { name: "Set goal" }).click();
  await expect(page.getByRole("heading", { name: "Too early to say" })).toBeVisible();

  // Old scores from a spreadsheet: a bad line stops everything, then the right sheet goes in.
  const lines = FLAT.slice(1).map((s, i) => `Wren,${ago(10 - i)},${s}`);
  await bringIn(page, ["child,date,score", ...lines, "Nobody,2026-10-05,12"].join("\n"));
  await expect(page.getByRole("heading", { name: "1 line needs a fix" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Save/ })).toHaveCount(0);
  await page.getByLabel("Choose a CSV file").setInputFiles({ name: "old.csv", mimeType: "text/csv", buffer: Buffer.from(["child,date,score", ...lines].join("\n")) });
  await page.getByRole("button", { name: "Check the sheet" }).click();
  await page.getByRole("button", { name: "Save 10 scores" }).click();
  await expect(page.getByText("10 scores saved.")).toBeVisible();

  // This week's score, typed on the one screen and sent with Enter.
  await page.goto("/app");
  await page.getByLabel("Wren, Reading aloud, new score").fill("44");
  await page.keyboard.press("Enter");
  await expect(page.getByText("last 44")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Change something 1" })).toBeVisible();

  await page.getByRole("link", { name: /Wren/ }).click();
  await expect(page.getByRole("heading", { name: "Change something" })).toBeVisible();
  await checkPage(page);
  await page.getByText("All 12 scores").click();
  await page.getByRole("button", { name: /^Edit score/ }).first().click();
  await page.locator("table.scores").getByLabel("Score").fill("45");
  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  await expect(page.getByText("All 12 scores")).toBeVisible();

  await page.getByLabel("What changed?").fill("Three sessions a week in place of two.");
  await page.getByRole("button", { name: "Save the change" }).click();
  await expect(page.getByRole("heading", { name: "Too early to say" })).toBeVisible();
  await expect(page.getByText("teaching changed").first()).toBeVisible();

  await page.getByRole("button", { name: "Write to the parents" }).click();
  await page.waitForURL("**/letters/*");
  const preview = page.getByRole("region", { name: "How it will look" });
  await expect(preview).toContainText("Three sessions a week in place of two.");
  await expect(preview).toContainText("Corner Practice");
  await checkPage(page);
  const box = page.getByLabel("Text of the letter");
  await box.fill(`${await box.inputValue()}\n\nSee you on Tuesday.`);
  await expect(preview).toContainText("See you on Tuesday.");
  await page.getByRole("button", { name: "Save letter" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.reload();
  await expect(preview).toContainText("See you on Tuesday.");
  await page.emulateMedia({ media: "print" });
  await expect(box).toBeHidden(); await expect(page.locator("header")).toBeHidden();
  await expect(preview).toBeVisible(); await expect(page.locator(".pocket")).toBeVisible();
  await page.emulateMedia({ media: "screen" });

  await page.goto("/app"); await page.getByRole("link", { name: /Wren/ }).click();
  await page.getByRole("button", { name: "Write a meeting page" }).click();
  await page.waitForURL("**/letters/*");
  await expect(preview).toContainText("Finding: Too early to say.");
  expect(errors).toEqual([]);
});

test("a mistyped score is asked about before it counts", async ({ page }) => {
  const errors = watch(page), part = page.getByRole("region", { name: "Reading aloud", exact: true });
  await signUp(page); await addChild(page, "Nell"); const nell = page.url();
  await setGoal(page, { start: "40", from: ago(9), goal: "68", to: ahead(14) }); await page.getByRole("button", { name: "Set goal" }).click(); await expect(page.getByRole("heading", { name: "Too early to say" })).toBeVisible();
  const lines = [44, 47, 47, 52, 55, 58, 61].map((s, i) => `Nell,${ago(8 - i)},${s}`);
  await bringIn(page, ["child,date,score", ...lines, `Nell,${ago(1)},640`].join("\n")); await expect(page.getByRole("row", { name: /640 Is this right\?/ })).toBeVisible(); await checkPage(page);
  await page.getByRole("button", { name: "Save 8 scores" }).click(); await expect(page.getByText("8 scores saved.")).toBeVisible();
  await page.goto("/app"); await expect(page.locator(".kid")).toContainText("640 on"); await expect(page.locator(".kid")).toContainText("is not counted until you say it is right"); await checkPage(page);
  await page.goto(nell); await expect(part.getByRole("heading", { name: "On course" })).toBeVisible(); await expect(part.getByRole("heading", { name: "Is 640 right?" })).toBeVisible(); await expect(part.getByText("Growth now", { exact: true })).toBeVisible(); await checkPage(page);
  await part.getByLabel("The right score").fill("64"); await part.getByRole("button", { name: "Save the right score" }).click(); await expect(part.getByRole("heading", { name: /Is .* right/ })).toHaveCount(0); await expect(part.getByRole("heading", { name: "On course" })).toBeVisible();
  // A score that is unlikely and true.
  await part.getByLabel("Score", { exact: true }).fill("140"); await part.getByRole("button", { name: "Add score" }).click(); await part.getByRole("button", { name: "Yes, 140 is right" }).click(); await expect(part.getByRole("heading", { name: /Is .* right/ })).toHaveCount(0); await expect(page.getByText("All 10 scores")).toBeVisible();
  expect(errors).toEqual([]);
});

test("every kind of check goes from goal to answer", async ({ page }) => {
  test.setTimeout(180_000);
  await signUp(page);
  await addChild(page, "Robin");
  for (const [n, k] of KINDS.entries()) {
    if (n) await page.getByText("Add another check").click();
    const own = k.id === "own", label = own ? "Letter names" : k.label;
    await setGoal(page, { kind: k.label, start: "20", from: ago(8), goal: "40", to: ahead(8) });
    if (own) { await page.getByLabel("Name of the check").fill(label); await page.getByRole("textbox", { name: "One point is" }).fill("letters named"); }
    if (own || k.id === "spelling") await page.getByLabel("Top score, if there is one").fill("52");
    await page.getByRole("button", { name: "Set goal" }).click();
    await expect(page.getByRole("heading", { name: label, exact: true })).toBeVisible();
    await bringIn(page, ["child,check,date,score", ...[22, 21, 25, 26, 27, 30, 31].map((s, i) => `Robin,${label},${ago(7 - i)},${s}`)].join("\n"));
    await page.getByRole("button", { name: "Save 7 scores" }).click();
    await expect(page.getByText("7 scores saved.")).toBeVisible();
    await page.goto("/app"); await page.getByRole("link", { name: /Robin/ }).first().click();
    const part = page.getByRole("region", { name: label, exact: true });
    await expect(part.getByText("Growth now", { exact: true })).toBeVisible();
    await expect(part.getByRole("heading", { name: /On course|Not clear yet/ })).toBeVisible();
  }
  await page.getByRole("button", { name: "Write to the parents" }).click();
  await page.waitForURL("**/letters/*");
  for (const l of ["Reading aloud", "Spelling", "Accuracy", "Letter names"]) await expect(page.getByRole("region", { name: "How it will look" })).toContainText(l);
  await page.goto("/app"); await page.getByRole("link", { name: /Robin/ }).first().click();
  await page.getByRole("button", { name: "Write a meeting page" }).click();
  await page.waitForURL("**/letters/*");
  await expect(page.getByRole("region", { name: "How it will look" })).toContainText("four in a row says");
  await page.goto("/app"); await checkPage(page);
});

test("a tutor sees only their own children; reset, export, delete", async ({ page, browser }) => {
  const errors = watch(page), email = await signUp(page), guest = newEmail("guest");
  await addChild(page, "Ash"); await addChild(page, "Birch");
  const birch = page.url();
  await openMenu(page);
  await page.getByRole("link", { name: "Practice", exact: true }).click();
  await page.getByLabel("Email of the person to invite").fill(guest);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext(), theirs = await other.newPage();
  await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Corner Practice" })).toBeVisible();
  await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest");
  await theirs.getByLabel("Password").fill(password);
  await theirs.getByRole("button", { name: "Create account and join" }).click();
  await theirs.waitForURL("**/app");
  await expect(theirs.getByText("Ash")).toHaveCount(0);

  await page.goto(birch);
  await page.getByText("Change name, note or tutor").click();
  await page.getByLabel("Tutor").selectOption({ label: "Guest" });
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("With Guest.")).toBeVisible();
  await theirs.goto("/app");
  await expect(theirs.getByRole("link", { name: "Birch" })).toBeVisible();
  await expect(theirs.getByText("Ash")).toHaveCount(0);
  await theirs.goto("/app/settings");
  await expect(theirs.getByRole("button", { name: "Delete practice" })).toHaveCount(0);
  await theirs.goto("/app/history");
  await expect(theirs.getByText("only an owner can read it")).toBeVisible();
  // The zone came from the browser when the workspace was made. Only an owner can change it.
  const here = page.url(), zone = page.getByRole("combobox", { name: "Time zone" });
  await page.goto("/app/settings"); await expect(zone).toHaveValue(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone));
  await zone.selectOption("America/Los_Angeles"); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.")).toBeVisible();
  await page.reload(); await expect(zone).toHaveValue("America/Los_Angeles"); await page.goto(here);
  await theirs.goto("/app/settings"); await expect(theirs.getByText("Pacific. An owner can change it.")).toBeVisible(); await expect(theirs.getByRole("combobox", { name: "Time zone" })).toHaveCount(0);
  await other.close();

  // Finish a child, bring them back, delete one.
  await page.getByRole("button", { name: "Mark as finished" }).click();
  await expect(page.getByText("Finished.")).toBeVisible();
  await page.getByRole("button", { name: "Bring back" }).click();
  await expect(page.getByRole("button", { name: "Mark as finished" })).toBeVisible();
  await page.getByRole("button", { name: "Delete child" }).click();
  await page.getByRole("button", { name: /^Yes/ }).click();
  await page.waitForURL("**/app");
  await expect(page.getByText("Birch")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Ash" })).toBeVisible();

  await openMenu(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await page.goto("/forgot");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email)));
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password");
  await expect(page.getByRole("link", { name: "Ash" })).toBeVisible();

  await page.goto("/app/settings");
  const zip = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download everything" }).click();
  expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete practice" }).click();
  await page.getByRole("button", { name: /^Yes/ }).click();
  await page.waitForURL("**/welcome");
  expect(errors).toEqual([]);
});

test("the cards on the home page move by pointer and by keyboard", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByRole("slider"), answer = page.locator(".hero .answer");
  await expect(cards).toHaveCount(9);
  await expect(answer).toContainText("Not clear yet");
  const last = cards.nth(8), was = Number(await last.getAttribute("aria-valuenow"));
  await last.focus(); await page.keyboard.press("ArrowDown"); await page.keyboard.press("PageDown");
  await expect(last).toHaveAttribute("aria-valuenow", String(was - 6));
  for (const i of [6, 7, 8]) {
    await cards.nth(i).scrollIntoViewIfNeeded();
    const b = (await cards.nth(i).boundingBox())!, f = (await page.locator(".hero .pocket-field").boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, f.y + f.height * 0.93, { steps: 5 }); await page.mouse.up();
  }
  await expect(answer).toContainText("Change something");
  await page.getByRole("button", { name: "Put the cards back" }).click();
  await expect(answer).toContainText("Not clear yet");
  await expect(last).toHaveAttribute("aria-valuenow", String(was));
});

test("the sample practice fills every screen without an account", async ({ page }) => {
  const errors = watch(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Open the sample practice" }).click();
  await page.waitForURL("**/app");
  await expect(page.getByText("Every child here is made up.")).toBeVisible();
  for (const h of ["Change something", "Goal reached", "Not clear yet", "On course", "Too early to say"]) await expect(page.getByRole("heading", { name: new RegExp(`^${h}`) })).toBeVisible();
  await checkPage(page);
  const links = await page.locator(".kid a, .bare a").evaluateAll((a) => [...new Set(a.map((x) => (x as HTMLAnchorElement).href))]);
  expect(links.length).toBe(8);
  for (const l of links) { await page.goto(l); await checkPage(page); }
  await page.goto("/app"); await page.getByRole("link", { name: /Theo/ }).click();
  await page.getByRole("link", { name: "Letter to the parents" }).click();
  await expect(page.getByRole("region", { name: "How it will look" })).toContainText("Theo is on course");
  for (const p of ["/app/history", "/app/settings", "/app/import", "/app/children/new"]) { await page.goto(p); await checkPage(page); }
  expect(errors).toEqual([]);
});

test("on a phone the links are behind one Menu button", async ({ page }, info) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu", exact: true }), link = page.locator("header").getByRole("link", { name: "Pricing" });
  await expect(page.getByRole("button", { name: "Open the sample practice" })).toBeInViewport();
  if (info.project.name !== "phone") { await expect(button).toBeHidden(); await expect(link).toBeVisible(); return; }
  await expect(link).toBeHidden();
  expect((await page.locator("header").boundingBox())!.height).toBeLessThan(80);
  await button.click(); await checkPage(page);
  await page.keyboard.press("Escape"); await expect(link).toBeHidden(); await expect(button).toBeFocused();
  await button.click(); await link.click();
  await page.waitForURL("**/pricing");
});

test("a message from the contact page is kept", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel("Your name").fill("Sam");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Message").fill("Hello there");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("status").filter({ hasText: /message/ })).toBeVisible();
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  test.setTimeout(180_000);
  for (const path of ["/", "/how-it-works", "/pricing", "/method", "/help", "/contact", "/privacy", "/terms", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) {
    await page.goto(path);
    if (path === "/help") for (const s of await page.locator("summary").all()) await s.click();
    await checkPage(page);
  }
  await signUp(page);
  for (const path of ["/app", "/app/history", "/app/settings", "/app/account", "/app/import"]) { await page.goto(path); await checkPage(page); }
});
