const test = require("node:test"),
  assert = require("node:assert/strict");
const { planning, shift, range, balance, report } = require("./engine");
const now = "1404/01/01";
const goal = {
  amount: 60,
  saved: 0,
  date: shift(now, 6),
  duration: 6,
  inflation: 0,
  priority: 3,
};
const bills = [
  { amount: 28, priority: 4, lock: true },
  { amount: 5, priority: 2, min: 1, flex: 90 },
  { amount: 2, priority: 1, min: 0, flex: 100 },
];
test("six months and priority order", () => {
  let plan = planning(40, bills, [goal], now).plans[1];
  assert.equal(plan.saving, 10);
  assert.deepEqual(
    plan.cuts.map((x) => x.amount),
    [2, 3],
  );
});
test("protected minimum and unreachable goal", () =>
  assert.equal(planning(35, bills, [goal], now).plans[1].shortfall, 4));
test("percentage and existing savings", () =>
  assert.equal(
    planning(100, [], [{ ...goal, percent: 20, saved: 30 }], now).need,
    15,
  ));
test("jalali leap day and monthly anchor", () => {
  assert.equal(shift("1403/12/30", 0, 1), now);
  assert.deepEqual(
    range(
      { entries: [{ date: "1404/06/31", repeat: 3, count: 2 }] },
      now,
      "1404/09/01",
    ).map((x) => x.date),
    ["1404/07/30", "1404/06/31"],
  );
});
test("transfers preserve wealth, reserve recurring payments", () => {
  const p = {
    plan: 1,
    accounts: [
      { id: 1, amount: 410 },
      { id: 2, amount: 0 },
    ],
    income: 410,
    goals: [],
    entries: [
      { id: 1, kind: 2, account: 1, to: 2, amount: 50, date: now },
      {
        id: 2,
        kind: 0,
        account: 1,
        date: shift(now, 0, 4),
        amount: 100,
        repeat: 3,
      },
    ],
  };
  assert.equal(balance(p, 1, now), 360);
  assert.equal(report(p, now).daily, 10);
  assert.equal(report(p, now).cash, 410);
});
test("message import requires currency and explicit direction", () => {
  const { parseMessage } = require("./engine");
  assert.deepEqual(parseMessage("برداشت ۱٬۰۰۰ ریال"), { amount: 100, kind: 0 });
  assert.equal(parseMessage("رمز ۲۳۴۵۶"), null);
});
test("finite daily series and month boundaries", () => {
  const p = {
    entries: [{ date: now, repeat: 1, count: 5, amount: 1, kind: 1 }],
    accounts: [],
  };
  assert.equal(balance(p, null, shift(now, 2)), 5);
  assert.equal(range(p, shift(now, 0, 2), shift(now, 0, 10)).length, 3);
});
test("short deadlines never reserve more than the remaining target", () => {
  const plans = planning(
    100,
    [],
    [{ ...goal, date: shift(now, 1) }],
    now,
  ).plans;
  assert.equal(plans[2].saving, 60);
});
test("early settlement preserves previous installments and cancels future ones", () => {
  const { settle } = require("./engine");
  const debt = {
    id: 1,
    debt: true,
    amount: 10,
    kind: 0,
    date: now,
    repeat: 3,
    count: 6,
  };
  const entries = settle({ entries: [debt] }, debt, shift(now, 1), 35, 2);
  assert.equal(balance({ entries, accounts: [] }, null, shift(now, 12)), -55);
});
test("reject malformed backup", () =>
  assert.throws(() => require("./engine").validateProfile({})));
