import { Intro, Calc, toolsMenu, extraPanel } from "./Features";
import { useColorScheme } from "react-native";
import { palette, surface, chip, night } from "./ui";
import { actual, cycle } from "./engine";
import * as Haptics from "expo-haptics";
import React, { useState, useEffect, useRef } from "react";
import {
  AppState,
  Pressable,
  View,
  ScrollView,
  Modal,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Switch,
  ActivityIndicator,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  useFonts,
  Vazirmatn_400Regular,
  Vazirmatn_700Bold,
} from "@expo-google-fonts/vazirmatn";
import {
  House,
  ChartNoAxesCombined,
  Plus,
  Target,
  Wallet,
  Bell,
  Eye,
  EyeOff,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  X,
  CalendarDays,
  Plane,
  Landmark,
  Coins,
  Check,
  Settings,
  ArrowLeftRight,
  ShieldCheck,
  Calculator,
  Users,
  FileDown,
  Cloud,
  Repeat,
  Receipt,
  ChartPie,
} from "lucide-react-native";
import {
  T,
  Tap,
  Tile,
  Card,
  Btn,
  Field,
  Head,
  Choices,
  Landscape,
  Bar,
  row,
  between,
  grow,
  ink,
  muted,
  green,
  purple,
  red,
  pale,
  line,
  num,
  fa,
  digits,
} from "./ui";
import {
  today,
  valid,
  shift,
  range,
  month,
  sum,
  balance,
  report,
  daysBetween,
  validateProfile,
  debtStatus,
  settle,
  parseMessage,
} from "./engine";
import {
  entry,
  profile,
  demo,
  id,
  cats as defaults,
  icons,
  colors,
  kinds,
  frequency,
  types,
} from "./data";
import * as api from "./services";
import CloudPanel from "./CloudPanel";
const titles = ["خانه", "گزارش‌ها", "ثبت", "برنامه", "حساب‌ها"],
  nav = [House, ChartNoAxesCombined, Plus, Target, Wallet];
const months =
  "فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند".split(
    " ",
  );
const dateLabel = (d) =>
  fa(+d.slice(8) + " " + months[+d.slice(5, 7) - 1] + " " + d.slice(0, 4));
const empty = () => ({ profiles: [], index: 0 });
function Item({ icon, c, title, sub, onPress, right }) {
  return (
    <Tap onPress={onPress} style={[row, { minHeight: 49 }]}>
      {icon && <Tile icon={icon} c={c} />}
      <View style={grow}>
        <T b>{title}</T>
        {!!sub && (
          <T c={muted} s={12}>
            {sub}
          </T>
        )}
      </View>
      {right ?? (onPress && <ChevronLeft color={muted} size={18} />)}
    </Tap>
  );
}
function Toggle({ label, value, set }) {
  return (
    <View style={between}>
      <T>{label}</T>
      <Switch
        value={!!value}
        onValueChange={set}
        trackColor={{ true: purple }}
      />
    </View>
  );
}
function Pair({ a, b, c = ink }) {
  return (
    <View style={between}>
      <T c={muted} style={grow}>
        {a}
      </T>
      <T b c={c}>
        {b}
      </T>
    </View>
  );
}
const hint = (text) => (
  <T c={muted} s={13}>
    {text}
  </T>
);
export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}
function Main() {
  const [fonts, err] = useFonts({
    regular: Vazirmatn_400Regular,
    bold: Vazirmatn_700Bold,
  });
  const [advanced, expand] = useState(false);
  const [db, dbSet] = useState(),
    [tab, tabSet] = useState(0),
    [sheet, show] = useState(""),
    [f, form] = useState({}),
    [error, msg] = useState(""),
    [fail, setFail] = useState(false),
    [locked, lock] = useState(false),
    [hide, mask] = useState(false),
    [now, setNow] = useState(today()),
    [offset, period] = useState(0),
    [filter, filterSet] = useState(0),
    [search, find] = useState("");
  const system = useColorScheme();
  const [undo, saveUndo] = useState(null);
  useEffect(() => {
    if (undo) {
      const timer = setTimeout(() => saveUndo(null), 6500);
      return () => clearTimeout(timer);
    }
  }, [undo]);
  palette(db?.theme === 2 || (!db?.theme && system === "dark"), db?.accent);
  const scroll = useRef(null),
    modal = useRef(null);
  useEffect(() => {
    api
      .read()
      .then((d) => {
        lock(!api.web && !!d?.lock);
        dbSet(d || empty());
      })
      .catch(() => setFail(true));
  }, []);
  useEffect(() => {
    const timer = setInterval(() => setNow(today()), 60000);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "background" && db?.lock) {
        show("");
        lock(true);
      }
      if (s === "active") setNow(today());
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [db?.lock]);
  const center = {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  };
  if (fail || err)
    return (
      <View style={center}>
        <T>خواندن داده‌ها یا قلم ممکن نشد. برنامه را دوباره باز کنید.</T>
      </View>
    );
  if (!db || !fonts)
    return (
      <View style={center}>
        <ActivityIndicator color={purple} />
      </View>
    );
  if (locked)
    return (
      <View style={center}>
        <ShieldCheck color={purple} size={60} />
        <Btn
          onPress={async () => {
            if (await api.unlock()) lock(false);
          }}
        >
          باز کردن حساب
        </Btn>
      </View>
    );
  async function restore(password) {
    const data = await api.restore(password);
    if (!data) return;
    if (!data.profiles?.length) throw Error();
    const profiles = data.profiles.map((x) => {
      report(validateProfile(x), now);
      return { ...x, id: id(), cloud: undefined };
    });
    commit({
      ...db,
      profiles: [...db.profiles, ...profiles],
      index: db.profiles.length,
    });
    go(0);
  }
  if (!db.profiles.length)
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: pale, direction: "ltr" }}
      >
        <Intro
          restore={restore}
          finish={(x) => commit({ ...db, profiles: [x] })}
        />
      </SafeAreaView>
    );
  const p = {
      custom: [],
      envelopes: [],
      wishes: [],
      splits: [],
      ...db.profiles[db.index],
    },
    cats = defaults.concat(p.custom),
    r = report(p, now),
    factor = db.rial ? 10 : 1,
    unit = db.rial ? "ریال" : "تومان",
    money = (x) => (hide ? "••••" : num(x * factor) + " " + unit),
    plan = r.plans[p.plan];
  function open(s, x = {}) {
    expand(!!x.repeat || !!x.alert);
    form({ ...x });
    msg("");
    show(s);
    modal.current?.scrollTo({ y: 0, animated: false });
  }
  const close = () => open("");
  function go(i) {
    if (i === 2) return add();
    tabSet(i);
    period(0);
    find("");
    filterSet(0);
    close();
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  function commit(data) {
    dbSet(data);
    api.save(data).catch(() =>
      open("خطا", {
        text: "ذخیره روی دستگاه انجام نشد. نسخه پشتیبان بگیرید.",
      }),
    );
  }
  function update(delta) {
    if (
      delta.entries ||
      delta.trash ||
      delta.accounts ||
      delta.goals ||
      delta.assets ||
      delta.envelopes
    )
      saveUndo({ p, index: db.index });
    if (!api.web && db.haptic !== false)
      Haptics.selectionAsync().catch(() => {});

    commit({
      ...db,
      profiles: db.profiles.map((v, i) =>
        i === db.index ? { ...v, ...delta } : v,
      ),
    });
  }
  function put(key, x) {
    update({ [key]: [x, ...p[key].filter((v) => v.id !== x.id)] });
    close();
  }
  function add(kind = 0) {
    open("تراکنش", {
      ...entry(),
      account:
        p.accounts.find((a) => a.id === p.defaultId)?.id || p.accounts[0].id,
      kind,
      cat: kind ? 8 : 0,
    });
  }
  function edit(x) {
    const source = p.entries.find((e) => e.id === x.id);
    if (source.repeat || source.manual || source.marks || source.date > now)
      return open("جزئیات پرداخت", {
        source,
        date: x.date,
        amount: source.marks?.[x.date] || 0,
      });
    open("تراکنش", source);
  }
  function setup() {
    open("دوره و برنامه", {
      income: p.income,
      span: p.span || 0,
      anchor: p.anchor || now,
      payday: p.payday || 1,
      buffer: p.buffer || 0,
      hours: p.hours || 0,
      basis: p.basis || 0,
    });
  }
  function change(k, v) {
    form({ ...f, [k]: v });
    msg("");
  }
  function field(k, label, numeric = false, cash = false, props = {}) {
    return (
      <Field
        label={label + (cash ? " (" + unit + ")" : "")}
        numeric={numeric}
        value={cash ? (f[k] || 0) * factor : f[k]}
        set={(v) => change(k, cash ? v / factor : v)}
        {...props}
      />
    );
  }
  const amount = (k = "amount", label = "مبلغ") => field(k, label, true, true);
  const date = () =>
    field("date", "تاریخ شمسی", false, false, {
      value: fa(f.date),
      set: (v) => change("date", digits(v)),
      placeholder: "۱۴۰۵/۰۱/۰۱",
    });
  const choices = (k, items) => (
    <Choices items={items} value={f[k]} set={(v) => change(k, v)} />
  );
  const toggle = (k, label) => (
    <Toggle label={label} value={f[k]} set={(v) => change(k, v)} />
  );
  function remove(key) {
    return (
      p[key].some((x) => x.id === f.id) && (
        <Btn
          soft
          danger
          onPress={() => {
            if (
              key === "accounts" &&
              (p.accounts.length === 1 ||
                p.entries.some((x) => x.account === f.id || x.to === f.id))
            )
              return msg("حساب آخر یا دارای تراکنش قابل حذف نیست.");
            open("تأیید حذف", { key, id: f.id });
          }}
        >
          حذف {f.repeat ? "کل مجموعه" : ""}
        </Btn>
      )
    );
  }
  function submit(fn, label = "ذخیره") {
    return (
      <Btn
        onPress={async () => {
          try {
            if (
              Object.values(f).some(
                (x) => typeof x === "number" && !Number.isSafeInteger(x),
              )
            )
              return msg("مبلغ را به تومان کامل وارد کنید.");
            await fn();
          } catch (e) {
            msg("عملیات انجام نشد. دسترسی و اطلاعات را بررسی کنید.");
          }
        }}
      >
        {label}
      </Btn>
    );
  }
  function stateLabel(x) {
    const source = p.entries.find((e) => e.id === x.id);
    const mark = source?.marks?.[x.date];
    return mark === "cancel"
      ? "لغو شده"
      : x.date > now
        ? "برنامه‌ریزی‌شده"
        : mark > 0 && mark < source.amount
          ? "جزئی"
          : source?.manual && !mark
            ? x.date < now
              ? "عقب‌افتاده"
              : "منتظر تأیید"
            : x.kind === 1
              ? "دریافت شد"
              : "انجام شد";
  }
  const transaction = (x) => (
    <Item
      key={x.id + x.date}
      icon={icons[x.cat] || Receipt}
      c={colors[x.cat]}
      title={x.title}
      sub={
        cats[x.cat] +
        " • " +
        (x.date === now ? "امروز" : fa(x.date)) +
        " • " +
        stateLabel(x)
      }
      onPress={() => edit(x)}
      right={
        <View>
          <T
            b
            c={[ink, green, purple][x.kind]}
            style={{ writingDirection: "ltr" }}
          >
            {hide ? "••••" : ["−", "+", "↔ "][x.kind] + num(x.amount * factor)}
          </T>
          <T s={11} c={muted}>
            {unit}
          </T>
        </View>
      }
    />
  );
  const goalCard = (x) => (
    <Tap
      key={x.id}
      onPress={() =>
        open("هدف", { mode: 0, ...p.goals.find((g) => g.id === x.id) })
      }
    >
      <Card>
        <Item
          icon={x.title.includes("سفر") ? Plane : Target}
          title={x.title}
          sub={dateLabel(x.date)}
          right={
            <T b c={purple} s={19}>
              {x.paused
                ? "متوقف"
                : num((100 * x.saved) / (x.target || x.amount || 1)) + "٪"}
            </T>
          }
        />
        <Bar value={x.saved / (x.target || x.amount || 1)} />
        <Pair a={money(x.saved)} b={"از " + money(x.target || x.amount)} />
      </Card>
    </Tap>
  );
  const due = [
    ...r.overdue,
    ...range(p, shift(now, 0, 1), shift(now, 0, 30)).filter(
      (x) => !x.cancelled,
    ),
  ];
  const shortcuts = p.entries.filter((x) => x.star && !x.debt && !x.adjust);
  function duplicate(x, instant) {
    const { marks, skip, until, ...source } = x;
    const copy = {
      ...source,
      id: id(),
      date: now,
      count: 0,
      repeat: 0,
      star: false,
      manual: false,
      subscription: false,
      alert: false,
    };
    if (instant) put("entries", copy);
    else open("تراکنش", copy);
  }
  function home() {
    return (
      <>
        <View style={between}>
          <Tap style={row} onPress={() => open("فضاهای مالی")}>
            <View
              style={{
                backgroundColor: chip,
                borderRadius: 24,
                width: 46,
                height: 46,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <T b s={20} c={purple}>
                {p.title[0]}
              </T>
            </View>
            <View>
              <View style={[row, { gap: 5 }]}>
                <T s={17} b>
                  {p.title}
                </T>
                <ChevronDown size={16} color={ink} />
              </View>
              <T s={12} c={muted}>
                {dateLabel(now)}
              </T>
            </View>
          </Tap>
          <Tap accessibilityLabel="یادآوری‌ها" onPress={() => open("سررسیدها")}>
            <Tile icon={Bell} c={ink} bg={surface} />
            {!!due.length && (
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: red,
                  position: "absolute",
                  top: 8,
                  right: 10,
                  borderWidth: 1,
                  borderColor: "white",
                }}
              />
            )}
          </Tap>
        </View>
        <View
          style={{
            borderRadius: 26,
            overflow: "hidden",
            backgroundColor: purple,
            padding: 20,
            minHeight: 204,
            justifyContent: "space-between",
          }}
        >
          <Landscape />
          <View style={{ alignItems: "flex-end" }}>
            <Tap
              accessibilityLabel="نمایش موجودی"
              onPress={() => mask(!hide)}
              style={row}
            >
              <T c="white">موجودی کل</T>
              {hide ? (
                <EyeOff color="white" size={17} />
              ) : (
                <Eye color="white" size={17} />
              )}
            </Tap>
            <T s={30} b c="white" numberOfLines={1} adjustsFontSizeToFit>
              {hide ? "••••••" : num(r.cash * factor)}{" "}
              <T s={13} c="white">
                {unit}
              </T>
            </T>
          </View>
          <View style={[between, { paddingTop: 15 }]}>
            {[r.earned, r.spent].map((v, i) => (
              <View
                key={i}
                style={[
                  grow,
                  { borderRightWidth: i, borderColor: "#ffffff40" },
                ]}
              >
                <View style={[row, { gap: 6, paddingRight: i * 16 }]}>
                  {i ? (
                    <ArrowUpRight color="#ffb89a" size={18} />
                  ) : (
                    <ArrowDownLeft color="#73f6cf" size={18} />
                  )}
                  <T s={12} c="#ebeaff">
                    {i ? "هزینه این دوره" : "درآمد این دوره"}
                  </T>
                </View>
                <T b c="white" s={17} style={{ paddingRight: i * 16 }}>
                  {hide ? "••••" : num(v * factor)}
                </T>
              </View>
            ))}
          </View>
        </View>
        <Tap onPress={() => open("بودجه روزانه")}>
          <Card>
            <Pair
              a={r.freeCash < 0 ? "کسری تا حقوق بعدی" : "موجودی آزاد"}
              b={money(Math.abs(r.freeCash))}
              c={r.freeCash < 0 ? red : green}
            />
            <Bar
              value={Math.max(0, r.freeCash) / Math.max(1, r.cash)}
              c={green}
            />
            <Item
              icon={CalendarDays}
              c={green}
              title="سقف خرج امروز"
              sub={num(daysBetween(now, r.next)) + " روز تا پایان دوره"}
              right={
                <T b s={16} c={green}>
                  {money(r.daily)}
                </T>
              }
            />
          </Card>
        </Tap>
        <View style={between}>
          {[
            ["هزینه", ArrowUpRight, red, () => add()],
            ["درآمد", ArrowDownLeft, green, () => add(1)],
            ["انتقال", ArrowLeftRight, purple, () => addTransfer()],
            ["شبیه‌ساز", Calculator, "#c77c14", () => open("شبیه‌ساز")],
          ].map(([title, I, c, fn]) => (
            <Tap
              key={title}
              style={{ flex: 1, alignItems: "center", gap: 4 }}
              onPress={fn}
            >
              <Tile icon={I} c={c} size={48} />
              <T s={12} b>
                {title}
              </T>
            </Tap>
          ))}
        </View>
        <View style={row}>
          <Btn soft style={grow} onPress={() => open("تقویم مالی")}>
            تقویم مالی
          </Btn>
          <Btn soft style={grow} onPress={() => open("پاکت‌ها")}>
            پاکت‌ها
          </Btn>
        </View>
        {!!shortcuts.length && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {shortcuts.map((x) => (
              <Btn key={x.id} soft onPress={() => duplicate(x, true)}>
                ＋ {x.title} • {money(x.amount)}
              </Btn>
            ))}
          </ScrollView>
        )}
        {(db.cards || [0, 1, 2]).map((i) =>
          db.hidden?.includes(i) ? null : (
            <React.Fragment key={i}>
              {i === 0 ? (
                due.length > 0 && (
                  <>
                    <Head action="همه" onPress={() => open("سررسیدها")}>
                      سررسیدها
                    </Head>
                    <Card>{due.slice(0, 3).map(transaction)}</Card>
                  </>
                )
              ) : i === 1 ? (
                <>
                  {" "}
                  <Head action="همه اهداف" onPress={() => go(3)}>
                    هدف پس‌انداز
                  </Head>
                  {r.targets.length ? (
                    goalCard(r.targets[0])
                  ) : (
                    <Btn soft onPress={newGoal}>
                      تعریف اولین هدف
                    </Btn>
                  )}
                </>
              ) : (
                <>
                  <Head action="مشاهده همه" onPress={() => go(1)}>
                    تراکنش‌های اخیر
                  </Head>
                  <Card>
                    {r.rows.length
                      ? r.rows.slice(0, 5).map(transaction)
                      : hint("هنوز تراکنشی در این دوره ثبت نشده.")}
                  </Card>
                </>
              )}
            </React.Fragment>
          ),
        )}
        {p.title.includes("• نمونه") && (
          <Btn onPress={() => open("فضای جدید")}>شروع با حساب شخصی</Btn>
        )}
      </>
    );
  }
  function addTransfer() {
    if (p.accounts.length < 2)
      return open("حساب بانکی", { id: id(), type: 0, amount: 0 });
    open("تراکنش", {
      ...entry(),
      kind: 2,
      cat: 11,
      account:
        p.accounts.find((a) => a.id === p.defaultId)?.id || p.accounts[0].id,
      to: p.accounts[1].id,
    });
  }
  function newGoal() {
    open("هدف", {
      id: id(),
      date: shift(now, 6),
      start: now,
      saved: 0,
      amount: 0,
      priority: 3,
      inflation: 0,
      mode: 0,
    });
  }
  function plans() {
    return (
      <>
        <View style={row}>
          <Btn soft style={grow} onPress={() => open("پاکت‌ها")}>
            پاکت‌ها
          </Btn>
          <Btn soft style={grow} onPress={() => open("فهرست خرید")}>
            خرید آینده
          </Btn>
        </View>
        <Card>
          <Pair a="درآمد مبنای دوره" b={money(r.income)} />
          <Pair a="هزینه و تعهدات دوره" b={money(r.spent + r.pending)} />
          <Pair a="پس‌انداز لازم در دوره" b={money(r.need)} c={purple} />
          <Pair
            a="مبنای برنامه"
            b={
              r.divisor === 1
                ? "دوره جاری"
                : "میانگین " + num(r.divisor) + " دوره"
            }
          />
          <Btn soft onPress={setup}>
            تنظیم درآمد و دوره
          </Btn>
        </Card>
        <Head action="هدف جدید +" onPress={newGoal}>
          اهداف من
        </Head>
        {[...r.targets, ...p.goals.filter((x) => x.paused)].map(goalCard)}
        {!p.goals.length &&
          hint("مبلغ یا درصدی از درآمد را برای پس‌انداز انتخاب کنید.")}
        <Head>برنامه پیشنهادی</Head>
        {hint(
          "کاهش‌ها بر اساس الگوی دوره انتخابی پیشنهاد می‌شوند. سهم هر هدف با اولویت بالاتر زودتر تأمین می‌شود.",
        )}
        <Choices
          items={[
            "راحت",
            p.pressure && p.pressure !== 100 ? "دلخواه" : "متعادل",
            "فشرده",
          ]}
          value={p.plan}
          set={(plan) => update({ plan })}
        />
        <Card>
          {p.plan === 1 && (
            <>
              <Pair a="سهم هدف در برنامه" b={num(p.pressure || 100) + "٪"} />
              <Choices
                items={["۶۰٪", "۸۰٪", "۱۰۰٪", "۱۲۰٪", "۱۵۰٪"]}
                value={[60, 80, 100, 120, 150].indexOf(p.pressure || 100)}
                set={(i) => update({ pressure: [60, 80, 100, 120, 150][i] })}
              />
            </>
          )}
          <Pair a="پس‌انداز هر دوره" b={money(plan.saving)} c={green} />
          <Pair a="کاهش هزینه‌ها" b={money(sum(plan.cuts))} />
          {plan.shortfall > 0 && (
            <T c={red}>
              برای رسیدن به موعد، هر دوره {money(plan.shortfall)} کسری دارید.
              درآمد را افزایش دهید یا موعد را تغییر دهید.
            </T>
          )}
          {plan.allocations.map((g) => (
            <Pair
              key={g.id}
              a={
                g.title +
                " • " +
                (!g.remaining
                  ? "تکمیل شد"
                  : g.amount
                    ? num(Math.ceil(g.remaining / g.amount)) + " دوره"
                    : "بدون بودجه")
              }
              b={money(g.amount)}
            />
          ))}
          {plan.cuts.map((x) => (
            <Pair
              key={x.id}
              a={x.title + " از " + money(x.before)}
              b={"به " + money(x.before - x.amount)}
            />
          ))}
          {hint(
            "انتخاب برنامه بلافاصله بودجه روزانه را تغییر می‌دهد. پس‌انداز واقعی را با ویرایش مبلغ کنارگذاشته‌شده در هدف به‌روز کنید.",
          )}
        </Card>
        <Btn onPress={() => open("شبیه‌ساز")}>شبیه‌سازی تصمیم مالی</Btn>
      </>
    );
  }
  function reports() {
    const { start, end: fullEnd } = cycle(p, now, offset),
      end = offset ? fullEnd : now;
    const data = actual(p, start, end),
      rows = data.filter(
        (x) =>
          (!filter || x.kind === filter - 1) &&
          (x.title + " " + x.note + " " + cats[x.cat]).includes(search.trim()),
      );
    const history = [-5, -4, -3, -2, -1, 0].map((i) => {
      const { start: d, end: last } = cycle(p, now, offset + i),
        a = actual(p, d, i === 0 ? end : last);
      return {
        date: d,
        earn: sum(a.filter((x) => x.kind === 1)),
        cost: sum(a.filter((x) => !x.kind)),
        net: balance(p, null, i === 0 ? end : last),
      };
    });
    const max = Math.max(1, ...history.flatMap((x) => [x.earn, x.cost]));
    const current = history[5],
      prev = history[4];
    const groups = cats
      .map((title, i) => ({
        title,
        i,
        v: sum(data.filter((x) => !x.kind && x.cat === i)),
      }))
      .filter((x) => x.v)
      .sort((a, b) => b.v - a.v);
    const debt = sum(r.rows.filter((x) => x.debt && !x.kind));
    const clamp = (x) => Math.min(1, Math.max(0, x));
    const score = r.earned
      ? Math.round(
          25 * clamp((r.earned - r.spent) / (0.2 * r.earned)) +
            20 * clamp(1 - debt / r.earned) +
            20 *
              clamp(
                (r.income - plan.saving) / Math.max(1, r.spent + r.pending),
              ) +
            20 *
              clamp(
                sum(
                  p.goals.filter((x) => x.emergency),
                  (x) => x.saved,
                ) / Math.max(1, 3 * r.spent),
              ) +
            (15 * history.filter((x) => x.earn).length) / 6,
        )
      : 0;
    function download(pdf) {
      api
        .exportRows(
          [
            ["تاریخ", "عنوان", "نوع", "دسته", unit, "حساب", "شرح"],
            ...rows.map((x) => [
              x.date,
              x.title,
              kinds[x.kind],
              cats[x.cat],
              factor * x.amount,
              p.accounts.find((a) => a.id === x.account)?.title,
              x.note,
            ]),
          ],
          pdf,
        )
        .catch(() => open("خطا", { text: "خروجی تهیه نشد." }));
    }
    return (
      <>
        <View style={between}>
          <Btn soft onPress={() => period(offset - 1)}>
            دوره قبل
          </Btn>
          <T b>{fa(start)}</T>
          <Btn soft onPress={() => period(Math.min(0, offset + 1))}>
            {offset ? "دوره بعد" : "این دوره"}
          </Btn>
        </View>
        <Card>
          <View style={between}>
            <T b c={green}>
              درآمد
            </T>
            <T b c={purple}>
              هزینه
            </T>
            <T s={12} c={muted}>
              ۶ دوره اخیر
            </T>
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-end",
              height: 145,
            }}
          >
            {history.map((x) => (
              <Tap
                onPress={() => period(offset + history.indexOf(x) - 5)}
                key={x.date}
                style={[grow, { alignItems: "center", gap: 7 }]}
              >
                <View style={[row, { alignItems: "flex-end", gap: 3 }]}>
                  {[x.earn, x.cost].map((v, i) => (
                    <View
                      key={i}
                      style={{
                        height: Math.max(3, (110 * v) / max),
                        backgroundColor: i ? purple : "#23bb98",
                        width: 12,
                        borderRadius: 5,
                      }}
                    />
                  ))}
                </View>
                <T s={11}>
                  {p.span
                    ? fa(x.date.slice(5))
                    : months[+x.date.slice(5, 7) - 1]}
                </T>
              </Tap>
            ))}
          </View>
          <Pair
            a="نرخ پس‌انداز"
            b={
              current.earn
                ? num((100 * (current.earn - current.cost)) / current.earn) +
                  "٪"
                : "—"
            }
          />
          <Pair
            a="روزهای بدون هزینه"
            b={num(
              daysBetween(start, end) +
                1 -
                new Set(data.filter((x) => !x.kind).map((x) => x.date)).size,
            )}
          />
          <Pair
            a="هزینه هفت روز آخر"
            b={money(
              sum(actual(p, shift(end, 0, -6), end).filter((x) => !x.kind)),
            )}
          />
          <Pair a="درآمد" b={money(current.earn)} />
          <Pair
            a="هزینه دوره‌ای"
            b={money(sum(data.filter((x) => x.repeat && !x.kind)))}
          />
          <Pair
            a="هزینه موردی"
            b={money(sum(data.filter((x) => !x.repeat && !x.kind)))}
          />
          {!offset && (
            <Btn soft onPress={() => open("چشم‌انداز")}>
              پیش‌بینی ۳، ۶ و ۱۲ ماه آینده
            </Btn>
          )}
          <Pair a="هزینه" b={money(current.cost)} />
          <Pair
            a="خالص دوره"
            b={money(current.earn - current.cost)}
            c={purple}
          />
          {prev.cost > 0 &&
            hint(
              "تغییر هزینه نسبت به کل دوره پیش " +
                num(100 * (current.cost / prev.cost - 1)) +
                "٪",
            )}
          {!offset && (
            <>
              <Pair a="سقف خرج برنامه" b={money(r.income - plan.saving)} />
              <Pair
                a="موجودی پیش‌بینی‌شده پایان دوره"
                b={money(balance(p, null, r.end, true))}
              />
              <Tap onPress={() => open("سلامت مالی", { history })}>
                <Pair
                  a="سلامت مالی • جزئیات"
                  b={r.earned ? num(score) + " از ۱۰۰" : "درآمد ثبت نشده"}
                  c={green}
                />
              </Tap>
            </>
          )}
        </Card>
        {!!groups.length && (
          <Card>
            {groups.map((x) => (
              <Tap
                onPress={() => {
                  find(x.title);
                  filterSet(1);
                }}
                key={x.i}
                style={{ gap: 6 }}
              >
                <Pair
                  a={x.title + " • " + num((x.v / current.cost) * 100) + "٪"}
                  b={money(x.v)}
                />
                <Bar value={x.v / current.cost} c={colors[x.i]} />
              </Tap>
            ))}
          </Card>
        )}
        <Head>تراکنش‌ها</Head>
        <Field label="جست‌وجوی عنوان، دسته یا شرح" value={search} set={find} />
        <Choices items={["همه", ...kinds]} value={filter} set={filterSet} />
        <Card>
          {rows.length ? rows.map(transaction) : hint("تراکنشی پیدا نشد.")}
        </Card>
        <View style={row}>
          <Btn style={grow} soft onPress={() => download(false)}>
            خروجی Excel
          </Btn>
          <Btn style={grow} soft onPress={() => download(true)}>
            گزارش PDF
          </Btn>
        </View>
      </>
    );
  }
  function accounts() {
    const debts = p.entries
      .filter((x) => x.debt)
      .map((x) => ({
        ...x,
        ...debtStatus(x, now),
      }));
    const value = sum(p.assets, (x) => Math.round(x.quantity * x.amount));
    const remaining = sum(debts, (x) => x.owed * (x.kind ? 1 : -1));
    return (
      <>
        <Card>
          <Item
            title={p.title}
            icon={Users}
            sub="تغییر فرد یا افزودن فضای خانوادگی و کاری"
            onPress={() => open("فضاهای مالی")}
          />
          <Pair
            a="دارایی خالص با مانده تعهدات"
            b={money(r.cash + value + remaining)}
          />
        </Card>
        <Head
          action="حساب جدید +"
          onPress={() => open("حساب بانکی", { id: id(), amount: 0, type: 0 })}
        >
          حساب‌ها
        </Head>
        <Card>
          {p.accounts.map((a) => (
            <Item
              key={a.id}
              title={a.title}
              icon={Wallet}
              sub={types[a.type]}
              onPress={() => open("حساب بانکی", a)}
              right={<T b>{money(balance(p, a.id, now))}</T>}
            />
          ))}
        </Card>
        <Head
          action="افزودن +"
          onPress={() => open("دارایی", { id: id(), quantity: 1 })}
        >
          طلا، ارز و دارایی
        </Head>
        {!!p.assets.length && (
          <Card>
            {p.assets.map((x) => (
              <Item
                key={x.id}
                title={x.title}
                sub={
                  fa(x.quantity) +
                  " واحد" +
                  (x.cost
                    ? " • سود " + money(x.quantity * x.amount - x.cost)
                    : "")
                }
                icon={Coins}
                onPress={() => open("دارایی", x)}
                right={<T b>{money(x.amount * x.quantity)}</T>}
              />
            ))}
          </Card>
        )}
        <Head
          action="تعهد جدید +"
          onPress={() =>
            open("تعهد", {
              ...entry(),
              debt: true,
              cat: 12,
              repeat: 3,
              lock: true,
              account:
                p.accounts.find((a) => a.id === p.defaultId)?.id ||
                p.accounts[0].id,
              count: 1,
              rate: 0,
            })
          }
        >
          اقساط، چک و قرض
        </Head>
        <Card>
          {hint(
            "برای تأیید یک قسط از تقویم و برای تسویه زودتر از ویرایش مجموعه استفاده کن.",
          )}
          <Choices
            items={["مانده کمتر", "بهره بالاتر"]}
            value={p.method || 0}
            set={(method) => update({ method })}
          />
          {debts
            .sort((a, b) => (p.method ? b.rate - a.rate : a.owed - b.owed))
            .map((x) => (
              <Item
                key={x.id}
                icon={Landmark}
                title={x.title}
                sub={num(x.left) + " قسط " + (x.kind ? "دریافتنی" : "پرداختنی")}
                right={<T b>{money(x.owed)}</T>}
                onPress={() => edit(x)}
              />
            ))}
        </Card>
        <Card>
          <Item
            title="ثبت از متن پیام بانکی"
            icon={Receipt}
            onPress={() => open("پیام بانکی")}
          />
          <Item
            title="تراکنش‌های دوره‌ای و آینده"
            icon={Repeat}
            onPress={() => open("دوره‌ای و آینده")}
          />
          <Item
            title="تنظیمات و پشتیبان‌گیری"
            icon={Settings}
            onPress={() => open("تنظیمات")}
          />
          <Item
            title="همگام‌سازی و اشتراک‌گذاری"
            icon={Cloud}
            onPress={() => open("فضای ابری")}
          />
        </Card>
      </>
    );
  }
  function panel() {
    const title = field("title", "نام");
    const priority = (
      <>
        <T b>اولویت از کم به زیاد</T>
        <Choices
          items={["۱", "۲", "۳", "۴", "۵"]}
          value={f.priority - 1}
          set={(i) => change("priority", i + 1)}
        />
      </>
    );
    const account = (k, label) => (
      <>
        <T b>{label}</T>
        <Choices
          items={p.accounts.map((x) => x.title)}
          value={p.accounts.findIndex((x) => x.id === f[k])}
          set={(i) => change(k, p.accounts[i].id)}
        />
      </>
    );
    switch (sheet) {
      case "ابزارها":
        return toolsMenu(open, p);
      case "جزئیات پرداخت": {
        const x = f.source,
          marks = { ...x.marks };
        const mark = (v) => {
          if (v === undefined) delete marks[f.date];
          else marks[f.date] = v;
          put("entries", { ...x, marks });
        };
        return (
          <>
            <T b s={18}>
              {x.title} • {fa(f.date)}
            </T>
            <Pair a={stateLabel({ ...x, date: f.date })} b={money(x.amount)} />
            {f.date <= now && (
              <>
                <Btn onPress={() => mark(x.amount)}>
                  {x.kind === 1 ? "تأیید دریافت" : "تأیید پرداخت کامل"}
                </Btn>
                {amount("amount", "مجموع پرداخت‌شده این نوبت")}
                {submit(() => {
                  if (!f.amount || f.amount > x.amount)
                    return msg("مبلغ معتبر وارد کن");
                  mark(f.amount);
                }, "ثبت مبلغ جزئی")}
              </>
            )}
            <Btn soft onPress={() => mark("cancel")}>
              لغو همین نوبت
            </Btn>
            {marks[f.date] !== undefined && (
              <Btn soft onPress={() => mark(undefined)}>
                بازنشانی وضعیت
              </Btn>
            )}
            {!!x.repeat && !x.debt && (
              <>
                <Btn
                  soft
                  onPress={() =>
                    open("تراکنش", {
                      ...x,
                      date: f.date,
                      repeat: 0,
                      count: 0,
                      marks: undefined,
                      until: undefined,
                      id: id(),
                      original: x.id,
                      splitAt: f.date,
                      scope: 1,
                    })
                  }
                >
                  ویرایش فقط این نوبت
                </Btn>
                <Btn
                  soft
                  onPress={() =>
                    open("تراکنش", {
                      ...x,
                      date: f.date,
                      marks: undefined,
                      id: id(),
                      original: x.id,
                      splitAt: f.date,
                      scope: 2,
                      count: x.count
                        ? x.count -
                          range({ entries: [x] }, x.date, shift(f.date, 0, -1))
                            .length
                        : 0,
                    })
                  }
                >
                  ویرایش از این نوبت به بعد
                </Btn>
              </>
            )}
            <Btn soft onPress={() => open(x.debt ? "تعهد" : "تراکنش", x)}>
              ویرایش {x.repeat ? "کل مجموعه" : "تراکنش"}
            </Btn>
            {!x.debt && (
              <Btn soft onPress={() => duplicate(x, false)}>
                تکرار برای امروز
              </Btn>
            )}
          </>
        );
      }
      case "پیام بانکی":
        return (
          <>
            {hint(
              "متن پیام برداشت یا واریز را با واحد پول وارد کنید. رمز، کد تأیید و شماره کارت را حذف کنید. متن پیام ذخیره نمی‌شود.",
            )}
            {field("sms", "متن پیام")}
            {submit(() => {
              const x = parseMessage(f.sms || "");
              if (!x)
                return msg(
                  "نوع یا مبلغ پیدا نشد. مبلغ باید به تومان کامل باشد.",
                );
              open("تراکنش", {
                ...entry(),
                ...x,
                account:
                  p.accounts.find((a) => a.id === p.defaultId)?.id ||
                  p.accounts[0].id,
                cat: x.kind ? 8 : 7,
              });
            }, "بررسی پیش از ثبت")}
          </>
        );
      case "تراکنش":
      case "تعهد":
        return (
          <>
            <Choices
              items={f.debt ? ["پرداختنی", "دریافتنی"] : kinds}
              value={f.kind}
              set={(kind) =>
                form({
                  ...f,
                  kind,
                  cat: f.debt ? 12 : [0, 8, 11][kind],
                  to:
                    kind === 2
                      ? p.accounts.find((a) => a.id !== f.account)?.id
                      : undefined,
                })
              }
            />
            {amount("amount", f.debt ? "مبلغ هر قسط" : "مبلغ")}
            <Tap onPress={() => change("calc", !f.calc)}>
              <T c={purple} b>
                ماشین‌حساب ± × ÷
              </T>
            </Tap>
            {f.calc && (
              <Calc
                factor={factor}
                apply={(amount) => form({ ...f, calc: false, amount })}
              />
            )}
            {!!p.hours &&
              !!r.income &&
              !!f.amount &&
              !f.kind &&
              hint(
                "معادل " +
                  fa(((f.amount * p.hours) / r.income).toFixed(1)) +
                  " ساعت کار",
              )}
            {field("title", "عنوان", false, false, {
              placeholder: cats[f.cat],
            })}
            {!f.debt && f.kind !== 2 && (
              <>
                <Choices
                  items={cats}
                  value={f.cat}
                  set={(v) => change("cat", v)}
                />
              </>
            )}
            {account("account", f.kind === 2 ? "مبدأ" : "حساب")}
            {!f.kind &&
              p.envelopes
                .filter((x) => x.cat === f.cat)
                .map((x) => {
                  const left =
                    x.amount -
                    sum(
                      r.rows.filter(
                        (y) => !y.kind && y.cat === f.cat && y.id !== f.id,
                      ),
                    ) -
                    (f.amount || 0);
                  return (
                    <T key={x.id} c={left < 0 ? red : green}>
                      {left < 0 ? "عبور از سقف پاکت " : "مانده پاکت "}
                      {money(Math.abs(left))}
                    </T>
                  );
                })}
            {f.kind === 2 && account("to", "مقصد")}
            {!f.debt && (
              <Btn soft onPress={() => expand(!advanced)}>
                {advanced ? "بستن جزئیات" : "تاریخ، تکرار، اولویت و توضیحات"}
              </Btn>
            )}
            {(f.debt || advanced) && (
              <>
                {date()}
                {!f.debt && choices("repeat", frequency)}
                {!!f.repeat && (
                  <>
                    {field(
                      "count",
                      f.debt
                        ? "تعداد اقساط ماهانه"
                        : "تعداد دفعات • صفر برای نامحدود",
                      true,
                    )}
                    {hint(
                      "ثبت خودکار است مگر تأیید دستی را روشن کنید. تغییرات این فرم روی همه دفعات مجموعه اعمال می‌شود.",
                    )}
                  </>
                )}
                {f.debt &&
                  field("rate", "درصد سود سالانه برای ترتیب تسویه", true)}
                {!f.kind && !f.debt && (
                  <>
                    {priority}
                    {toggle("lock", "محافظت در برابر کاهش")}
                    {!f.lock && (
                      <>
                        {amount("min", "حداقل هزینه ماهانه")}
                        {field("flex", "حداکثر کاهش به درصد", true)}
                      </>
                    )}
                  </>
                )}
                {toggle("manual", "نیاز به تأیید در سررسید")}
                {!f.debt && (
                  <>
                    {toggle("star", "میانبر ثبت یک‌لمسی")}
                    {toggle("unusual", "حذف از میانگین تاریخی")}
                    {!f.kind && toggle("subscription", "اشتراک")}
                  </>
                )}
                {field("note", "توضیحات")}
                {toggle("alert", "نمایش در سررسیدها")}
              </>
            )}
            {submit(
              () => {
                if (
                  !f.amount ||
                  !valid(f.date) ||
                  f.flex > 100 ||
                  (f.debt && !f.count)
                )
                  return msg("مبلغ، تاریخ، درصد و تعداد را بررسی کنید.");
                if (f.kind === 2 && (!f.to || f.to === f.account))
                  return msg("دو حساب متفاوت انتخاب کنید.");
                if (
                  Object.values(f.marks || {}).some(
                    (v) => typeof v === "number" && v > f.amount,
                  )
                )
                  return msg("مبلغ کمتر از پرداخت ثبت شده است.");
                const { original, scope, splitAt, calc, ...data } = f;
                const item = { ...data, title: f.title.trim() || cats[f.cat] };
                if (original) {
                  const entries = p.entries.map((x) =>
                    x.id !== original
                      ? x
                      : scope === 1
                        ? { ...x, marks: { ...x.marks, [splitAt]: "cancel" } }
                        : { ...x, until: shift(splitAt, 0, -1) },
                  );
                  update({ entries: [item, ...entries] });
                  close();
                } else put("entries", item);
                if (
                  !f.repeat &&
                  !f.debt &&
                  p.entries.some((x) => x.id === f.id)
                )
                  return;
                if (
                  f.kind === 1 &&
                  !f.manual &&
                  f.date <= now &&
                  !p.envelopes.length &&
                  !f.debt
                )
                  open("تقسیم درآمد", { base: f.amount });
              },
              "ثبت " + (f.debt ? "تعهد" : kinds[f.kind]),
            )}
            {f.debt && p.entries.some((x) => x.id === f.id) && (
              <Btn
                soft
                onPress={() => {
                  const source = p.entries.find((x) => x.id === f.id);
                  const { left, owed } = debtStatus(source, now);
                  if (left <= 0) return msg("تمام اقساط اعمال شده‌اند.");
                  open("تسویه زودهنگام", {
                    source,
                    amount: owed,
                  });
                }}
              >
                تسویه باقی‌مانده امروز
              </Btn>
            )}
            {!f.debt && p.entries.some((x) => x.id === f.id) && (
              <Btn soft onPress={() => duplicate(f, false)}>
                ثبت مجدد برای امروز
              </Btn>
            )}
            {remove("entries")}
          </>
        );
      case "تسویه زودهنگام":
        return (
          <>
            {hint(
              "اقساط قبلی حفظ می‌شوند. اقساط آینده با یک تراکنش به مبلغ نهایی امروز جایگزین می‌شوند.",
            )}
            {amount("amount", "مبلغ توافق‌شده")}
            {submit(() => {
              update({ entries: settle(p, f.source, now, f.amount, id()) });
              close();
            }, "تأیید تسویه")}
          </>
        );
      case "هدف":
        return (
          <>
            {title}
            {choices("mode", ["مبلغ مشخص", "درصد درآمد"])}
            {f.mode ? (
              field("percent", "درصد درآمد هر دوره", true)
            ) : (
              <>
                {amount("amount", "مبلغ هدف")}
                {field("inflation", "تورم فرضی سالانه به درصد", true)}
              </>
            )}
            {amount("saved", "کنارگذاشته‌شده از موجودی حساب‌ها")}
            {hint("موعد هدف • تعداد ماه‌ها از اختلاف ماه شمسی محاسبه می‌شود.")}
            {date()}
            <Choices
              items={["۳ ماه", "۶ ماه", "۱۲ ماه"]}
              value={[3, 6, 12].findIndex((n) => shift(now, n) === f.date)}
              set={(i) => change("date", shift(now, [3, 6, 12][i]))}
            />
            {priority}
            {toggle("emergency", "صندوق اضطراری")}
            {toggle("paused", "توقف موقت")}
            {submit(() => {
              if (
                !f.title?.trim() ||
                !valid(f.date) ||
                f.date <= (f.start || now) ||
                (f.mode ? !f.percent || f.percent > 100 : !f.amount) ||
                f.inflation > 500
              )
                return msg("نام، مقدار و تاریخ آینده را بررسی کنید.");
              let duration = Math.max(1, month(f.date) - month(f.start || now));
              if (
                !Number.isSafeInteger(
                  Math.ceil(
                    f.amount * (1 + f.inflation / 100) ** (duration / 12),
                  ),
                )
              )
                return msg("مبلغ نهایی بیش از محدوده محاسبه است.");
              put("goals", {
                ...f,
                duration,
                start: f.start || now,
                percent: f.mode ? f.percent : 0,
              });
            })}
            {remove("goals")}
          </>
        );
      case "حساب بانکی":
      case "دارایی": {
        const asset = sheet === "دارایی",
          key = asset ? "assets" : "accounts";
        return (
          <>
            {title}
            {asset ? (
              <>
                {field("quantity", "تعداد (اعشار با نقطه)", false, false, {
                  keyboardType: "decimal-pad",
                })}
                {amount("cost", "بهای تمام‌شده کل با کارمزد")}
                {!!f.cost && (
                  <Pair
                    a="سود و زیان"
                    b={money(
                      (Number(digits(String(f.quantity)).replace("٫", ".")) ||
                        0) *
                        (f.amount || 0) -
                        f.cost,
                    )}
                  />
                )}
              </>
            ) : (
              choices("type", types)
            )}
            {amount("amount", asset ? "ارزش روز هر واحد" : "موجودی اولیه")}
            {submit(() => {
              if (
                !f.title?.trim() ||
                (asset &&
                  (!f.quantity ||
                    !f.amount ||
                    !(
                      Number(digits(String(f.quantity)).replace("٫", ".")) > 0
                    ) ||
                    !Number.isSafeInteger(
                      Math.round(
                        Number(digits(String(f.quantity)).replace("٫", ".")) *
                          f.amount,
                      ),
                    )))
              )
                return msg("نام و مقدار معتبر وارد کنید.");
              put(
                key,
                asset
                  ? {
                      ...f,
                      quantity: Number(
                        digits(String(f.quantity)).replace("٫", "."),
                      ),
                    }
                  : f,
              );
            })}
            {remove(key)}
          </>
        );
      }
      case "تأیید حذف":
        return (
          <>
            {hint("رکورد انتخابی از این فضای مالی حذف می‌شود.")}
            <Btn
              danger
              onPress={() => {
                update({
                  [f.key]: p[f.key].filter((x) => x.id !== f.id),
                  trash: [
                    {
                      date: now,
                      key: f.key,
                      item: p[f.key].find((x) => x.id === f.id),
                    },
                    ...(p.trash || []),
                  ].slice(0, 30),
                });
                close();
              }}
            >
              انتقال به سطل زباله
            </Btn>
            <Btn soft onPress={close}>
              انصراف
            </Btn>
          </>
        );
      case "درآمد مبنا":
        return (
          <>
            {amount("income", "درآمد پیش‌بینی‌شده ماهانه")}
            {hint("با صفر، مجموع درآمدهای ثبت‌شده همین ماه مبنا قرار می‌گیرد.")}
            {submit(() => {
              update({ income: f.income });
              close();
            })}
          </>
        );
      case "بودجه روزانه":
        return (
          <Card>
            <Pair a="موجودی" b={money(r.cash)} />
            <Pair a="کنارگذاشته‌شده" b={money(r.reserve)} />
            <Pair a="هزینه‌های پیش رو" b={money(r.pending)} />
            <Pair a="پس‌انداز برنامه" b={money(plan.saving)} />
            <Pair
              a="موجودی آزاد"
              b={money(r.freeCash)}
              c={r.freeCash < 0 ? red : green}
            />
            <Btn soft onPress={setup}>
              تنظیم دوره و ذخیره احتیاطی
            </Btn>
            <Pair a="سقف روزانه" b={money(r.daily)} c={green} />
            {hint(
              "کمترِ موجودی آزاد و درآمد باقی‌مانده، پس از کسر هزینه‌های آینده و سهم برنامه، بین روزهای باقی‌مانده تقسیم می‌شود.",
            )}
          </Card>
        );
      case "شبیه‌ساز": {
        let extra = f.extra || 0,
          buy = f.buy || 0,
          s = report(p, now, extra, buy),
          left = sum(r.targets, (x) => x.remaining);
        const eta = (n, x) =>
          !n
            ? "تکمیل شده"
            : x > 0
              ? num(Math.ceil(n / x)) + " ماه"
              : "غیرقابل دستیابی";
        return (
          <>
            {amount("buy", "خرید یک‌باره")}
            {amount("extra", "افزایش درآمد یا کاهش هزینه ماهانه")}
            <Card>
              <Pair a="موجودی بعد از خرید" b={money(s.cash)} />
              <Pair a="بودجه جدید امروز" b={money(s.daily)} />
              <Pair a="زمان فعلی با مازاد ماهانه" b={eta(left, r.free)} />
              <Pair a="با جبران هزینه خرید" b={eta(left + buy, s.free)} />
              {hint(
                "زمان‌ها با فرض اختصاص کل مازاد به اهداف فعلی و ثابت ماندن هزینه‌های ماه محاسبه شده‌اند. این آزمایش ذخیره نمی‌شود.",
              )}
            </Card>
          </>
        );
      }
      case "چشم‌انداز":
        return (
          <Card>
            {[3, 6, 12].map((n) => (
              <Pair
                key={n}
                a={num(n) + " ماه بعد"}
                b={money(r.cash + n * r.free * (p.span ? 30.44 / p.span : 1))}
              />
            ))}
            {hint(
              "بر مبنای تکرار درآمد و هزینه دوره مرجع و بدون تغییر قیمت دارایی‌ها.",
            )}
          </Card>
        );
      case "سلامت مالی":
        return (
          <>
            {hint(
              "شاخص آموزشی از ۱۰۰ با ۲۵ امتیاز برای پس‌انداز ۲۰ درصدی، ۲۰ برای نسبت پایین اقساط، ۲۰ برای رعایت سقف هزینه، ۲۰ برای ذخیره اضطراری سه ماه و ۱۵ برای ماه‌های دارای درآمد.",
            )}
            <Head>روند موجودی حساب‌ها</Head>
            {f.history.map((h) => (
              <Pair key={h.date} a={dateLabel(h.date)} b={money(h.net)} />
            ))}
          </>
        );
      case "سررسیدها":
      case "دوره‌ای و آینده": {
        let a =
          sheet === "سررسیدها"
            ? due
            : p.entries.filter((x) => x.repeat || x.date > now);
        return (
          <>
            {sheet === "سررسیدها" && hint("پرداخت‌های باز و ۳۰ روز آینده")}
            {a.length ? a.map(transaction) : hint("موردی برای نمایش نیست.")}
          </>
        );
      }
      case "فضاهای مالی":
        return (
          <>
            {hint(
              "فضاهای محلی روی این دستگاه در دسترس همه افرادی هستند که قفل اپ را باز می‌کنند.",
            )}
            {db.profiles.map((x, index) => (
              <Item
                key={x.id}
                icon={Users}
                title={x.title}
                right={index === db.index ? <Check color={green} /> : null}
                onPress={() => {
                  commit({ ...db, index });
                  go(0);
                }}
              />
            ))}
            <Btn onPress={() => open("فضای جدید")}>فضای جدید</Btn>
            <Btn soft onPress={() => open("تغییر نام", { title: p.title })}>
              ویرایش نام فضای فعلی
            </Btn>
          </>
        );
      case "تغییر نام":
      case "فضای جدید":
        return (
          <>
            {title}
            {submit(() => {
              if (!f.title?.trim()) return msg("نام را وارد کنید.");
              if (sheet === "تغییر نام") update({ title: f.title });
              else
                commit({
                  ...db,
                  index: db.profiles.length,
                  profiles: [...db.profiles, profile(f.title)],
                });
              go(0);
            })}
          </>
        );
      case "تنظیمات":
        return (
          <>
            <T b>ظاهر برنامه</T>
            <Choices
              items={["سیستم", "روشن", "تاریک"]}
              value={db.theme || 0}
              set={(theme) => commit({ ...db, theme })}
            />
            <Choices
              items={["بنفش", "سبز", "آبی"]}
              value={db.accent || 0}
              set={(accent) => commit({ ...db, accent })}
            />
            <Btn soft onPress={setup}>
              دوره مالی و میانگین هزینه
            </Btn>
            <T b>حساب پیش‌فرض</T>
            <Choices
              items={p.accounts.map((x) => x.title)}
              value={Math.max(
                0,
                p.accounts.findIndex((x) => x.id === p.defaultId),
              )}
              set={(i) => update({ defaultId: p.accounts[i].id })}
            />
            <T b>چیدمان خانه</T>
            {(db.cards || [0, 1, 2]).map((x, i) => (
              <View key={x} style={between}>
                <Toggle
                  label={["سررسیدها", "اهداف", "تراکنش‌ها"][x]}
                  value={!db.hidden?.includes(x)}
                  set={(v) =>
                    commit({
                      ...db,
                      hidden: v
                        ? db.hidden.filter((k) => k !== x)
                        : [...(db.hidden || []), x],
                    })
                  }
                />
                <Btn
                  soft
                  onPress={() =>
                    commit({
                      ...db,
                      cards: [
                        x,
                        ...(db.cards || [0, 1, 2]).filter((k) => k !== x),
                      ],
                    })
                  }
                >
                  ابتدای فهرست
                </Btn>
              </View>
            ))}
            <Toggle
              label="بازخورد لرزشی"
              value={db.haptic !== false}
              set={(haptic) => commit({ ...db, haptic })}
            />
            <Toggle
              label="نمایش و ورود به ریال"
              value={db.rial}
              set={(rial) => commit({ ...db, rial })}
            />
            {!api.web && (
              <>
                <Toggle
                  label="قفل دستگاه هنگام بازگشت"
                  value={db.lock}
                  set={async (v) => {
                    if (await api.unlock()) commit({ ...db, lock: v });
                    else msg("احراز هویت انجام نشد.");
                  }}
                />
                {submit(async () => {
                  await api.remind(db.profiles);
                  close();
                }, "زمان‌بندی اعلان سررسیدها")}
                {hint(
                  "تا ۵۰ روز سررسید در یک سال آینده. پس از تغییر تعهدات، دوباره زمان‌بندی کنید.",
                )}
              </>
            )}
            <Head>پشتیبان رمزگذاری‌شده</Head>
            {hint(
              "برای ساخت فایل، رمز حداقل ده‌کاراکتری انتخاب کن. بدون رمز امکان بازیابی نیست. برای فایل بتا رمز را خالی بگذار.",
            )}
            {field("password", "رمز فایل", false, false, {
              secureTextEntry: true,
            })}
            {submit(async () => {
              if (!f.password || f.password.length < 10)
                return msg("رمز باید حداقل ده کاراکتر باشد");
              msg("در حال رمزگذاری…");
              await api.backup({ profiles: db.profiles }, f.password);
              close();
            }, "دریافت پشتیبان")}
            {submit(() => restore(f.password), "بازیابی به‌عنوان فضای جدید")}
            {!api.web && (
              <Btn soft onPress={() => open("نسخه محلی قبلی")}>
                بازیابی ذخیره خودکار قبلی
              </Btn>
            )}
          </>
        );
      case "نسخه محلی قبلی":
        return (
          <>
            {hint("فضای قبلی به صورت کپی افزوده می‌شود.")}
            {submit(async () => {
              const old = await api.read(true);
              if (!old) return msg("ذخیره قبلی وجود ندارد");
              commit({
                ...db,
                index: db.profiles.length,
                profiles: [
                  ...db.profiles,
                  { ...old.profiles[old.index], id: id(), cloud: undefined },
                ],
              });
              go(0);
            })}
          </>
        );
      case "فضای ابری":
        return (
          <CloudPanel
            p={p}
            update={update}
            load={(x) => {
              report(validateProfile(x), now);
              commit({
                ...db,
                index: db.profiles.length,
                profiles: [...db.profiles, x],
              });
              go(0);
            }}
          />
        );
      default:
        return extraPanel({
          sheet,
          p,
          db,
          r,
          now,
          f,
          change,
          form,
          cats,
          open,
          close,
          update,
          field,
          amount,
          choices,
          toggle,
          submit,
          msg,
          transaction,
          money,
          Pair,
          put,
          remove,
          account,
          factor,
          unit,
          commit,
        });
      case "خطا":
        return hint(f.text);
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: pale, direction: "ltr" }}>
      <StatusBar barStyle={night ? "light-content" : "dark-content"} />
      <View
        style={{ flex: 1, width: "100%", maxWidth: 600, alignSelf: "center" }}
      >
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ gap: 16, padding: 18, paddingBottom: 40 }}
        >
          {tab !== 0 && (
            <View style={between}>
              <T b s={24}>
                {titles[tab]}
              </T>
              <Tap accessibilityLabel="تنظیمات" onPress={() => open("تنظیمات")}>
                <Tile icon={Settings} />
              </Tap>
            </View>
          )}
          {tab === 4 && (
            <Btn onPress={() => open("ابزارها")}>
              همه ابزارها • دنگ، ورود گروهی و بیشتر
            </Btn>
          )}
          {[home, reports, null, plans, accounts][tab]()}
        </ScrollView>
        {undo && undo.index === db.index && !sheet && (
          <Tap
            onPress={() => {
              commit({
                ...db,
                profiles: db.profiles.map((v, i) =>
                  i === db.index ? undo.p : v,
                ),
              });
              saveUndo(null);
            }}
            style={[
              between,
              {
                padding: 11,
                backgroundColor: ink,
                borderRadius: 13,
                marginHorizontal: 16,
              },
            ]}
          >
            <T c={surface}>تغییر ثبت شد</T>
            <T c={surface} b>
              بازگردانی ↶
            </T>
          </Tap>
        )}
        <View
          style={[
            between,
            {
              backgroundColor: surface,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              padding: 10,
              borderWidth: 1,
              borderColor: line,
            },
          ]}
        >
          {nav.map((I, i) => (
            <Tap
              key={i}
              accessibilityLabel={titles[i]}
              style={[grow, { alignItems: "center", gap: 3 }]}
              onPress={() => go(i)}
            >
              {i === 2 ? (
                <Tile icon={Plus} size={54} bg={purple} c="white" />
              ) : (
                <>
                  <I
                    color={i === tab ? purple : muted}
                    size={23}
                    strokeWidth={i === tab ? 2.5 : 1.8}
                  />
                  <T s={11} b c={i === tab ? purple : muted}>
                    {titles[i]}
                  </T>
                </>
              )}
            </Tap>
          ))}
        </View>
      </View>
      <Modal
        visible={!!sheet}
        animationType="slide"
        transparent
        onRequestClose={close}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "#11183177",
            direction: "ltr",
          }}
        >
          <Pressable onPress={close} style={grow} />
          <View
            style={{
              width: "100%",
              maxWidth: 600,
              alignSelf: "center",
              maxHeight: "90%",
              backgroundColor: surface,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              padding: 20,
            }}
          >
            <View style={[between, { paddingBottom: 12 }]}>
              <T s={20} b>
                {sheet}
              </T>
              <Tap accessibilityLabel="بستن" onPress={close}>
                <Tile icon={X} size={37} c={muted} />
              </Tap>
            </View>
            {!!error && <T c={red}>{error}</T>}
            <ScrollView
              ref={modal}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 15, paddingBottom: 34 }}
            >
              {panel()}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
