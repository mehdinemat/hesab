const { test } = require("node:test"),
  assert = require("node:assert/strict");
const {
  report,
  balance,
  cycle,
  actual,
  calculator,
  splitShares,
  shift,
  range,
} = require("./engine");
const now = "1405/01/12";
const p = {
  accounts: [{ id: "a", amount: 1000 }],
  entries: [],
  plan: 1,
  goals: [],
  income: 0,
};
const x = {
  id: "b",
  account: "a",
  date: "1405/01/10",
  amount: 300,
  kind: 0,
  repeat: 3,
  manual: true,
};
test("pending, partial and cancelled payments", () => {
  const q = { ...p, entries: [x] };
  assert.equal(report(q, now).cash, 1000);
  assert.equal(report(q, now).freeCash, 700);
  const partial = { ...p, entries: [{ ...x, marks: { [x.date]: 100 } }] };
  assert.equal(report(partial, now).cash, 900);
  assert.equal(report(partial, now).pending, 200);
  assert.equal(report(partial, now).freeCash, 700);
  assert.equal(
    report({ ...p, entries: [{ ...x, marks: { [x.date]: "cancel" } }] }, now)
      .freeCash,
    1000,
  );
});
test("payday clamps at month end then returns to original anchor", () => {
  const result = cycle({ ...p, payday: 31 }, now);
  assert.equal(result.start, "1404/12/29");
  assert.equal(result.next, "1405/01/31");
});
test("reconciliation does not inflate income", () => {
  const q = { ...p, entries: [{ ...x, manual: false, kind: 1, adjust: true }] };
  assert.equal(report(q, now).earned, 0);
  assert.equal(balance(q, null, now), 1300);
});
test("history ignores one-off purchases", () => {
  const first = { ...x, date: shift(x.date, -3), manual: false };
  const q = {
    ...p,
    income: 500,
    basis: 3,
    entries: [first, { ...first, id: "u", unusual: true }],
  };
  assert.equal(report(q, now).free, 200);
});
test("safe expression parser", () => {
  assert.equal(calculator("۳٬۰۰۰+۲*۵۰"), 3100);
  assert.equal(calculator("1/0"), null);
  assert.equal(calculator("1;alert()"), null);
});
test("shared expenses conserve whole tomans", () => {
  const { people, moves } = splitShares(
    ["a", "b", "c"],
    [100, 0, 0],
    [1, 1, 1],
  );
  assert.equal(
    people.reduce((a, b) => a + b.net, 0),
    0,
  );
  assert.equal(
    moves.reduce((a, b) => a + b.amount, 0),
    67,
  );
});
test("authenticated backup and legacy recovery", async () => {
  const { seal, unseal } = require("./vault");
  const sealed = await seal(
    p,
    "1234567890",
    require("node:crypto").randomBytes,
  );
  assert.deepEqual(await unseal(sealed, "1234567890"), p);
  await assert.rejects(unseal(sealed, "wrong"));
  assert.deepEqual(await unseal(p, ""), p);
});
test("partial installments stay outstanding through early settlement", () => {
  const { settle, debtStatus } = require("./engine");
  const loan = { ...x, debt: true, count: 3, marks: { [x.date]: 50 } };
  assert.equal(debtStatus(loan, now).owed, 850);
  const entries = settle({ ...p, entries: [loan] }, loan, now, 800, "settled");
  assert.equal(balance({ ...p, entries }, null, shift(now, 5)), 150);
});
test("weekly period holds across a Jalali month boundary", () => {
  const q = { ...p, span: 7, anchor: "1405/01/30" };
  assert.deepEqual(cycle(q, "1405/02/01"), {
    start: "1405/01/30",
    end: "1405/02/05",
    next: "1405/02/06",
  });
});
