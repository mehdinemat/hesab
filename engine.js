const j = require("jalaali-js");
const pad = (n) => String(n).padStart(2, "0");
const stamp = (y, m, d) => [y, pad(m), pad(d)].join("/");
function today(date = new Date()) {
  let { jy, jm, jd } = j.toJalaali(date);
  return stamp(jy, jm, jd);
}
function dateOf(s) {
  let [y, m, d] = s.split("/").map(Number);
  let { gy, gm, gd } = j.toGregorian(y, m, d);
  return new Date(gy, gm - 1, gd, 12);
}
function valid(s) {
  return (
    /^1\d{3}\/\d\d\/\d\d$/.test(s) &&
    j.isValidJalaaliDate(...s.split("/").map(Number))
  );
}
function shift(s, months = 0, days = 0) {
  let [y, m, d] = s.split("/").map(Number);
  m += months - 1;
  y += Math.floor(m / 12);
  m = (((m % 12) + 12) % 12) + 1;
  const date = dateOf(stamp(y, m, Math.min(d, j.jalaaliMonthLength(y, m))));
  date.setDate(date.getDate() + days);
  return today(date);
}
const month = (s) => Number(s.slice(0, 4)) * 12 + Number(s.slice(5, 7));
const daysBetween = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 86400000);
const sum = (a, f = (x) => x.amount) => a.reduce((r, x) => r + f(x), 0);
function occurrences(x, start, end) {
  if (x.date > end) return [];
  let step = [0, 0, 0, 1, 12][x.repeat || 0],
    days = [0, 1, 7, 0, 0][x.repeat || 0];
  if (!step && !days) return x.date >= start ? [x] : [];
  let n = Math.max(
    0,
    step
      ? Math.floor((month(start) - month(x.date)) / step)
      : Math.floor(daysBetween(x.date, start) / days),
  );
  let out = [];
  for (; !x.count || n < x.count; n++) {
    let date = shift(x.date, n * step, n * days);
    if (date > end) break;
    if (date >= start && !x.skip?.includes(date)) out.push({ ...x, date });
  }
  return out;
}
const range = (p, a, b) =>
  p.entries
    .flatMap((x) => occurrences(x, a, b))
    .sort((a, b) => b.date.localeCompare(a.date));
function balance(p, id, end) {
  return (
    sum(
      p.accounts.filter((a) => !id || id === a.id),
      (a) => a.amount,
    ) +
    sum(p.entries, (x) => {
      let sign = !id || x.account === id ? (x.kind === 1 ? 1 : -1) : 0;
      if (x.kind === 2 && (!id || x.to === id)) sign++;
      if (!sign || x.date > end) return 0;
      let n =
        x.repeat === 1 || x.repeat === 2
          ? Math.floor(daysBetween(x.date, end) / (x.repeat === 1 ? 1 : 7)) + 1
          : null;
      return (
        sign *
        x.amount *
        (n
          ? Math.min(n, x.count || Infinity) -
            (x.skip || []).filter((d) => d <= end).length
          : occurrences(x, x.date, end).length)
      );
    })
  );
}
function planning(income, bills, goals, now) {
  const targets = goals
    .filter((g) => !g.paused)
    .map((g) => {
      const left = Math.max(1, month(g.date) - month(now));
      const target = g.percent
        ? Math.round(((income * g.percent) / 100) * g.duration)
        : Math.ceil(g.amount * (1 + g.inflation / 100) ** (g.duration / 12));
      const remaining = Math.max(0, target - g.saved);
      return {
        ...g,
        target,
        left,
        remaining,
        need: Math.ceil(remaining / left),
      };
    })
    .sort((a, b) => b.priority - a.priority);
  const need = sum(targets, (g) => g.need),
    free = income - sum(bills);
  const sorted = [...bills].sort((a, b) => a.priority - b.priority);
  const plans = [0.75, 1, 1.2].map((f) => {
    let gap = Math.max(0, Math.ceil(need * f) - free);
    const cuts = sorted
      .map((x) => {
        const amount = Math.min(
          gap,
          x.lock
            ? 0
            : Math.max(
                0,
                Math.min(
                  x.amount - x.min,
                  Math.floor((x.amount * x.flex) / 100),
                ),
              ),
        );
        gap -= amount;
        return { ...x, amount, before: x.amount };
      })
      .filter((x) => x.amount);
    const available = free + sum(cuts),
      saving = Math.max(0, Math.min(available, Math.ceil(need * f)));
    let rest = saving;
    const allocations = targets.map((g) => {
      const amount = Math.min(rest, Math.ceil(g.need * f), g.remaining);
      rest -= amount;
      return { ...g, amount };
    });
    return {
      saving,
      available,
      cuts,
      allocations,
      shortfall: Math.max(0, need - available),
    };
  });
  return { targets, plans, free, need };
}
function report(p, now, extra = 0, purchase = 0) {
  const start = now.slice(0, 8) + "01",
    next = shift(start, 1),
    end = shift(next, 0, -1);
  const rows = range(p, start, now),
    future = range(p, shift(now, 0, 1), end);
  const byKind = (a, k) => sum(a.filter((x) => x.kind === k));
  const earned = byKind(rows, 1),
    spent = byKind(rows, 0);
  const all = rows.concat(future);
  const bills = p.entries
    .filter((x) => x.kind === 0)
    .map((x) => ({ ...x, amount: sum(all.filter((r) => r.id === x.id)) }))
    .filter((x) => x.amount);
  const income = (p.income || byKind(all, 1)) + extra;
  const result = planning(income, bills, p.goals, now);
  const cash = balance(p, null, now) - purchase;
  const reserve = sum(p.goals, (g) => g.saved);
  const pending = byKind(future, 0);
  const saving = result.plans[p.plan].saving;
  const daily = Math.max(
    0,
    Math.floor(
      (Math.min(cash - reserve, income - spent - purchase) - pending - saving) /
        daysBetween(now, next),
    ),
  );
  return {
    ...result,
    earned,
    spent,
    income,
    cash,
    daily,
    rows,
    pending,
    reserve,
    end,
    next,
    start,
  };
}
module.exports = {
  today,
  valid,
  dateOf,
  shift,
  month,
  daysBetween,
  range,
  sum,
  balance,
  planning,
  report,
};
