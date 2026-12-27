import assert from "node:assert/strict";
import test from "node:test";
import { createLoginFlow } from "./loginFlow.js";

const user = { uid: "qa" };
function setup(overrides = {}) {
  const events = [];
  const flow = createLoginFlow({
    saveProfile: async u => events.push("profile:" + u.uid),
    importPreparedAccount: async u => events.push("import:" + u.uid),
    saveDraft: async u => events.push("draft:" + u.uid),
    onError: e => events.push(e.message),
    ...overrides,
  });
  return { events, flow };
}

test("login submits once even if Firebase notifies during registration and the admin import hangs", { timeout: 1500 }, async () => {
  const { promise, resolve } = Promise.withResolvers();
  let imports = 0;
  const { events, flow } = setup({
    importPreparedAccount: () => { imports++; return promise; },
  });
  const result = await flow.signIn(async () => {
    flow.observe(user);
    assert.deepEqual(events, []);
    return user;
  });
  flow.observe(user);
  assert.equal(result, true);
  assert.equal(imports, 1);
  assert.deepEqual(events, ["profile:qa", "draft:qa"]);
  resolve();
});

test("a failed profile or import cannot discard the pending link", async () => {
  for (const step of ["saveProfile", "importPreparedAccount"]) {
    const { flow, events } = setup({ [step]: async () => { throw new Error("unavailable"); } });
    await flow.signIn(async () => user);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(events.filter(x => x === "draft:qa").length, 1);
    assert.ok(events.includes("unavailable"));
  }
});

test("two simultaneous logins wait for a single confirmed draft write", async () => {
  const { promise, resolve } = Promise.withResolvers();
  let saves = 0;
  const { flow } = setup({ saveDraft: () => { saves++; return promise; } });
  let finished = false;
  const login = flow.signIn(async () => user).then(ok => { finished = ok; });
  assert.equal(await flow.signIn(async () => user), false);
  assert.equal(saves, 1);
  assert.equal(finished, false);
  resolve();
  await login;
  assert.equal(finished, true);
});

test("restoring a session syncs once without submitting drafts, logout permits a fresh sync", async () => {
  const { events, flow } = setup();
  flow.observe(user);
  flow.observe(user);
  await Promise.resolve();
  flow.observe(null);
  flow.observe(user);
  await Promise.resolve();
  assert.deepEqual(events, ["profile:qa", "import:qa", "profile:qa", "import:qa"]);
});

test("failed authentication does not save anything and permits a retry", async () => {
  const { flow, events } = setup();
  await assert.rejects(flow.signIn(async () => { throw new Error("denied"); }), /denied/);
  assert.deepEqual(events, []);
  await flow.signIn(async () => user);
  assert.equal(events.filter(x => x === "draft:qa").length, 1);
});
