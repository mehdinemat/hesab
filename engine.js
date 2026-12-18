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
  if (x.until && x.until < end) end = x.until;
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
    .flatMap((x) => occurrences(x, a, b).map(occurrence))
    .sort((a, b) => b.date.localeCompare(a.date));
function occurrence(x) {
  const mark = x.marks?.[x.date];
  const paid =
    mark === "cancel"
      ? 0
      : typeof mark === "number"
        ? mark
        : x.manual
          ? 0
          : x.amount;
  return {
    ...x,
    paid,
    cancelled: mark === "cancel",
    remaining: mark === "cancel" ? 0 : x.amount - paid,
  };
}
function actual(p, a, b) {
  return range(p, a, b)
    .filter((x) => x.paid > 0 && !x.adjust)
    .map((x) => ({ ...x, amount: x.paid }));
}
function balance(p, id, end, forecast = false) {
  return (
    sum(
      p.accounts.filter((a) => !id || id === a.id),
      (a) => a.amount,
    ) +
    sum(p.entries, (x) => {
      let sign = !id || id === x.account ? (x.kind === 1 ? 1 : -1) : 0;
      if (x.kind === 2 && (!id || x.to === id)) sign++;
      const stop = x.until && x.until < end ? x.until : end;
      if (!sign || x.date > stop) return 0;
      if (
        !x.manual &&
        !x.marks &&
        !x.skip &&
        (x.repeat === 1 || x.repeat === 2)
      )
        return (
          sign *
          x.amount *
          Math.min(
            x.count || Infinity,
            1 +
              Math.floor(daysBetween(x.date, stop) / (x.repeat === 1 ? 1 : 7)),
          )
        );
      return (
        sign *
        sum(occurrences(x, x.date, stop), (y) => {
          const v = occurrence(y);
          return forecast && !v.cancelled ? v.amount : v.paid;
        })
      );
    })
  );
}
function cycle(p, now, offset = 0) {
  if (p.span) {
    const start = shift(
      p.anchor,
      0,
      p.span * (offset + Math.floor(daysBetween(p.anchor, now) / p.span)),
    );
    return {
      start,
      next: shift(start, 0, p.span),
      end: shift(start, 0, p.span - 1),
    };
  }
  const day = p.payday || 1;
  const first = now.slice(0, 8) + "01";
  const at = (i) => {
    const base = shift(first, i);
    return shift(base, 0, Math.min(day, +shift(base, 1, -1).slice(-2)) - 1);
  };
  const i = (at(0) > now ? -1 : 0) + offset;
  return { start: at(i), next: at(i + 1), end: shift(at(i + 1), 0, -1) };
}
function outstanding(p, now) {
  return p.entries
    .filter((x) => x.manual || x.marks)
    .flatMap((x) =>
      occurrences(x, x.date, now)
        .map(occurrence)
        .filter((y) => y.remaining),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}
function planning(income, bills, goals, now, span = 0, pressure = 100) {
  const targets = goals
    .filter((g) => !g.paused)
    .map((g) => {
      const left = Math.max(
        1,
        span
          ? Math.ceil(daysBetween(now, g.date) / span)
          : month(g.date) - month(now),
      );
      const target = g.percent
        ? Math.round(
            ((income * g.percent) / 100) *
              (span
                ? Math.max(
                    1,
                    Math.ceil(daysBetween(g.start || now, g.date) / span),
                  )
                : g.duration),
          )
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
  const plans = [0.75, pressure / 100, 1.2].map((f) => {
    const requested = Math.min(
      Math.ceil(need * f),
      sum(targets, (g) => g.remaining),
    );
    let gap = Math.max(0, requested - free);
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
      saving = Math.max(0, Math.min(available, requested));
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
  const { start, next, end } = cycle(p, now);
  const rows = actual(p, start, now);
  const scheduled = range(p, start, end).filter(
    (x) => !x.cancelled && !x.adjust,
  );
  const byKind = (a, k) => sum(a.filter((x) => x.kind === k));
  const earned = byKind(rows, 1),
    spent = byKind(rows, 0);
  const overdue = outstanding(p, now);
  const pending =
    byKind(
      scheduled.filter((x) => x.date > now),
      0,
    ) +
    sum(
      overdue.filter((x) => !x.kind),
      (x) => x.remaining,
    );
  const history = p.basis || 0;
  let sample = scheduled,
    divisor = 1;
  if (history) {
    const begin = cycle(p, now, -history).start;
    const past = actual(p, begin, shift(start, 0, -1)).filter(
      (x) => !x.unusual,
    );
    if (past.length) {
      sample = past;
      divisor = history;
    }
  }
  const bills = p.entries
    .filter((x) => !x.kind)
    .map((x) => ({
      ...x,
      amount: Math.round(sum(sample.filter((y) => x.id === y.id)) / divisor),
    }))
    .filter((x) => x.amount);
  const income = (p.income || Math.round(byKind(sample, 1) / divisor)) + extra;
  const result = planning(income, bills, p.goals, now, p.span, p.pressure);
  const cash = balance(p, null, now) - purchase;
  const reserve = sum(p.goals, (g) => g.saved) + (p.buffer || 0);
  const saving = result.plans[p.plan].saving;
  const freeCash = cash - reserve - pending - saving;
  const daily = Math.max(
    0,
    Math.floor(
      Math.min(
        freeCash,
        income ? income - spent - purchase - pending - saving : freeCash,
      ) / daysBetween(now, next),
    ),
  );
  return {
    ...result,
    freeCash,
    overdue,
    divisor,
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

// Only parse an explicit amount next to a currency. Never store the message itself.
function parseMessage(text) {
  const raw = text.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16));
  const match = raw.match(/([0-9][0-9,٬]*)\s*(ریال|تومان)/);
  const incoming = /واریز|دریافت/.test(raw);
  if (!match || (!incoming && !/برداشت|خرید|پرداخت/.test(raw))) return null;
  const amount =
    Number(match[1].replace(/[,٬]/g, "")) / (match[2] === "ریال" ? 10 : 1);
  return amount > 0 && Number.isSafeInteger(amount)
    ? { amount, kind: incoming ? 1 : 0 }
    : null;
}
module.exports.parseMessage = parseMessage;

// Validate both shared data and backups before they reach the ledger or UI.
function validateProfile(p) {
  const n = (x) => Number.isSafeInteger(x) && x >= 0;
  const named = (x) => typeof x.id === "string" && typeof x.title === "string";
  const dated = (x) => typeof x.date === "string" && valid(x.date);
  const check = (value) => {
    if (!value) throw Error("Invalid profile");
  };
  check(
    (p.payday == null || (n(p.payday) && p.payday >= 1 && p.payday <= 31)) &&
      [0, 3, 6, 12].includes(p.basis || 0),
  );
  check(
    (p.custom || []).every((x) => typeof x === "string") &&
      (p.envelopes || []).every((x) => named(x) && n(x.amount) && n(x.cat)),
  );
  check(
    (!p.span || (n(p.span) && p.span <= 90 && valid(p.anchor))) &&
      n(p.buffer || 0) &&
      (!p.pressure || (n(p.pressure) && p.pressure <= 150)),
  );
  check(
    (p.trash || []).every(
      (x) =>
        [
          "entries",
          "accounts",
          "goals",
          "assets",
          "envelopes",
          "wishes",
          "splits",
        ].includes(x.key) &&
        named(x.item) &&
        valid(x.date),
    ),
  );
  check(
    (p.splits || []).every((x) => named(x) && typeof x.list === "string") &&
      (p.wishes || []).every((x) => named(x) && n(x.amount)),
  );
  check(named(p) && n(p.plan) && p.plan <= 2 && n(p.income));
  for (const list of [p.accounts, p.entries, p.assets, p.goals]) {
    check(
      Array.isArray(list) &&
        list.every((x) => named(x) && n(x.amount)) &&
        new Set(list.map((x) => x.id)).size === list.length,
    );
  }
  const ids = p.accounts.map((x) => x.id);
  check(ids.length && p.accounts.every((x) => n(x.type) && x.type < 5));
  check(
    p.assets.every(
      (x) =>
        Number.isFinite(x.quantity) &&
        x.quantity > 0 &&
        n(Math.round(x.quantity * x.amount)),
    ),
  );
  for (const x of p.entries) {
    check(
      dated(x) &&
        ids.includes(x.account) &&
        n(x.kind) &&
        x.kind <= 2 &&
        n(x.cat) &&
        x.cat < 13 + (p.custom || []).length,
    );
    check(x.kind !== 2 || (ids.includes(x.to) && x.account !== x.to));
    check(
      n(x.count) &&
        n(x.repeat) &&
        x.repeat <= 4 &&
        n(x.min) &&
        n(x.flex) &&
        x.flex <= 100 &&
        n(x.priority) &&
        typeof x.note === "string" &&
        (!x.skip || (Array.isArray(x.skip) && x.skip.every(valid))) &&
        (!x.until || valid(x.until)) &&
        (!x.marks ||
          Object.entries(x.marks).every(
            ([d, v]) => valid(d) && (v === "cancel" || (n(v) && v <= x.amount)),
          )),
    );
  }
  for (const x of p.goals)
    check(
      dated(x) &&
        n(x.saved) &&
        n(x.duration) &&
        x.duration > 0 &&
        n(x.inflation) &&
        n(x.priority) &&
        n(x.percent ?? 0),
    );
  return p;
}
module.exports.validateProfile = validateProfile;

function debtStatus(x, now) {
  const past = occurrences(x, x.date, now).map(occurrence);
  const future = Math.max(0, x.count - past.length);
  return {
    left: future + past.filter((y) => y.remaining).length,
    owed: future * x.amount + sum(past, (y) => y.remaining),
  };
}
function settle(p, source, now, amount, newId) {
  if (
    !source.debt ||
    !debtStatus(source, now).owed ||
    !Number.isSafeInteger(amount) ||
    amount <= 0
  )
    throw Error("Invalid settlement");
  const others = p.entries.filter((x) => x.id !== source.id);
  const payment = {
    ...source,
    title: "تسویه " + source.title,
    id: newId,
    date: now,
    count: 1,
    amount,
    repeat: 0,
    debt: false,
    manual: false,
    marks: undefined,
    alert: false,
  };
  const history = occurrences(source, source.date, now)
    .map(occurrence)
    .filter((x) => x.paid)
    .map((x) => ({
      ...source,
      id: source.id + "-" + x.date,
      date: x.date,
      amount: x.paid,
      manual: false,
      marks: undefined,
      repeat: 0,
      count: 1,
      debt: false,
      alert: false,
    }));
  return [payment, ...history, ...others];
}
module.exports.settle = settle;
module.exports.debtStatus = debtStatus;
function calculator(s) {
  const raw = s
    .replace(/[۰-۹٠-٩]/g, (d) => d.charCodeAt(0) % 16)
    .replace(/[٬, ]/g, "")
    .replace(/×/g, "*")
    .replace(/÷/g, "/");
  if (!/^\d+([+*/-]\d+)*$/.test(raw) || raw.length > 100) return null;
  let value = 0,
    term = 0;
  for (const [, op, n] of ("+" + raw).matchAll(/([+*/-])(\d+)/g)) {
    if (op === "+" || op === "-") {
      value += term;
      term = Number(n) * (op === "+" ? 1 : -1);
    } else term = op === "*" ? term * Number(n) : term / Number(n);
  }
  let result = value + term;
  return Number.isSafeInteger(result) && result >= 0 ? result : null;
}
function splitShares(names, paid, weights) {
  const total = sum(paid, (v) => v),
    units = sum(weights, (v) => v);
  if (!units || !total || !Number.isSafeInteger(total)) throw Error();
  let cumulative = 0,
    last = 0;
  const people = names.map((name, i) => {
    cumulative += weights[i];
    const next = Math.round((total * cumulative) / units),
      share = next - last;
    last = next;
    return { name, share, net: paid[i] - share };
  });
  const moves = [],
    ledger = people.map((x) => ({ ...x }));
  for (const a of ledger.filter((x) => x.net < 0))
    for (const b of ledger.filter((x) => x.net > 0)) {
      const amount = Math.min(-a.net, b.net);
      if (amount > 0) {
        moves.push({ from: a.name, to: b.name, amount });
        a.net += amount;
        b.net -= amount;
      }
    }
  return { people, moves, total };
}
module.exports = {
  ...module.exports,
  cycle,
  actual,
  outstanding,
  calculator,
  splitShares,
};
