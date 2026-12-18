import React, { useState } from "react";
import { View, ScrollView, Share } from "react-native";
import {
  CalendarDays,
  Wallet,
  ShieldCheck,
  ArrowDownLeft,
  Target,
  ChartPie,
  Coins,
  Users,
  Clock,
  Trash2,
  FileDown,
  Settings,
  Repeat,
  Receipt,
  Calculator,
  Landmark,
  Plus,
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
  chip,
  surface,
} from "./ui";
import {
  today,
  shift,
  actual,
  range,
  sum,
  calculator,
  balance,
  daysBetween,
  dateOf,
  splitShares,
  valid,
  parseMessage,
} from "./engine";
import { profile, entry, id, demo } from "./data";
import * as api from "./services";
const hint = (t) => (
  <T s={13} c={muted}>
    {t}
  </T>
);
export function Intro({ finish, restore }) {
  const [step, next] = useState(0),
    [f, set] = useState({ day: 1, kind: 0 });
  const [error, msg] = useState("");
  function input(k, label, numeric = true, extra = {}) {
    return (
      <Field
        label={label}
        value={f[k]}
        numeric={numeric}
        set={(v) => {
          set({ ...f, [k]: v });
          msg("");
        }}
        {...extra}
      />
    );
  }
  function start() {
    const p = profile(f.name?.trim() || ["شخصی", "خانوادگی", "کاری"][f.kind]);
    p.accounts[0].amount = f.cash || 0;
    p.income = f.income || 0;
    p.payday = f.day || 1;
    if (f.bill)
      p.entries.push({
        ...entry(),
        title: "تعهد ماهانه",
        date: today(),
        amount: f.bill,
        account: p.accounts[0].id,
        manual: true,
        repeat: 3,
        lock: true,
        cat: 7,
      });
    if (f.target)
      p.goals.push({
        id: id(),
        title: "پس‌انداز شش ماهه",
        duration: 6,
        start: today(),
        date: shift(today(), 6),
        amount: f.target,
        inflation: 0,
        saved: 0,
        mode: 0,
        priority: 3,
      });
    finish(p);
  }
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        width: "100%",
        maxWidth: 530,
        alignSelf: "center",
        gap: 20,
        padding: 24,
        paddingTop: 44,
      }}
    >
      <View style={between}>
        <Tile icon={[Wallet, Coins, Target, ShieldCheck][step]} size={64} />
        <T b c={purple}>
          حساب / {num(step + 1)} از ۴
        </T>
      </View>
      <Bar value={(step + 1) / 4} />
      <T b s={26}>
        {
          [
            "حسابت رو بساز",
            "درآمد و موجودی",
            "تعهدات و اهداف",
            "انتقال از نسخه قبلی",
          ][step]
        }
      </T>
      <Card>
        {step === 0 ? (
          <>
            {hint(
              "از همین دستگاه شروع کن. بعداً هم می‌تونی فضاهای جداگانه بسازی.",
            )}
            {input("name", "نام فضای مالی", false, {
              placeholder: "مثلاً خانه ما",
            })}
            <Choices
              items={["شخصی", "خانوادگی", "کاری"]}
              value={f.kind}
              set={(kind) => set({ ...f, kind })}
            />
          </>
        ) : step === 1 ? (
          <>
            {input("cash", "موجودی فعلی به تومان")}
            {input("income", "درآمد مورد انتظار ماهانه به تومان")}
            {input("day", "روز شروع دوره یا دریافت حقوق (۱ تا ۳۱)")}
            {hint(
              "درآمد تخمینی برای بودجه‌بندی است. دریافت واقعی را هنگام واریز ثبت کن.",
            )}
          </>
        ) : step === 2 ? (
          <>
            {input("bill", "تعهد ماهانه به تومان (اختیاری)")}
            {hint(
              "اولین سررسید امروز با تأیید دستی است. تاریخ و نام را در تقویم تغییر بده.",
            )}
            {input("target", "هدف پس‌انداز شش ماه آینده به تومان")}
          </>
        ) : (
          <>
            {hint(
              "فایل JSON بتا به رمز نیاز ندارد. فایل‌های جدید با رمز خودت باز می‌شوند.",
            )}
            {input("password", "رمز پشتیبان", false, { secureTextEntry: true })}
          </>
        )}
        {!!error && <T c={red}>{error}</T>}
        <Btn
          onPress={async () => {
            if (f.day > 31 && step === 1) return msg("روز شروع را اصلاح کن");
            if (step === 3) {
              try {
                await restore(f.password);
              } catch {
                msg("فایل یا رمز معتبر نیست.");
              }
              return;
            }
            if (step === 2) return start();
            next(step + 1);
          }}
        >
          {["ادامه", "ادامه", "ورود به حساب", "انتخاب فایل"][step]}
        </Btn>
        {step > 0 && (
          <Btn
            soft
            onPress={() => {
              next(step === 3 ? 0 : step - 1);
              msg("");
            }}
          >
            بازگشت
          </Btn>
        )}
      </Card>
      {!step && (
        <>
          <Btn soft onPress={() => next(3)}>
            بازیابی پشتیبان
          </Btn>
          <Btn soft onPress={() => finish(demo())}>
            آزمایش با داده‌های نمونه
          </Btn>
        </>
      )}
      {step < 2 && (
        <Tap
          onPress={() => {
            if (step === 1 && f.day > 31) return msg("روز شروع معتبر نیست");
            start();
          }}
        >
          <T c={muted} style={{ textAlign: "center" }}>
            شروع سریع با اطلاعات فعلی
          </T>
        </Tap>
      )}
    </ScrollView>
  );
}
export function Calendar({ p, now, transaction, money }) {
  const [selected, select] = useState(now);
  const first = selected.slice(0, 8) + "01",
    end = shift(first, 1, -1),
    pad = (dateOf(first).getDay() + 1) % 7;
  const items = range(p, first, end).filter((x) => !x.cancelled);
  const dates = Array.from({ length: +end.slice(-2) }, (_, i) =>
    shift(first, 0, i),
  );
  const todayItems = items.filter((x) => x.date === selected);
  let cash = balance(p, null, now);
  const future = range(p, shift(now, 0, 1), shift(now, 0, 60))
    .filter((x) => !x.cancelled && x.kind !== 2)
    .reverse();
  const short = future.find((x) => {
    cash += x.kind ? x.amount : -x.amount;
    return cash < 0;
  });
  return (
    <>
      <View style={between}>
        <Btn soft onPress={() => select(shift(first, -1))}>
          قبل
        </Btn>
        <Tap onPress={() => select(now)}>
          <T b>{fa(selected)} • امروز</T>
        </Tap>
        <Btn soft onPress={() => select(shift(first, 1))}>
          بعد
        </Btn>
      </View>
      <View style={{ flexDirection: "row-reverse", flexWrap: "wrap" }}>
        {[
          "ش",
          "ی",
          "د",
          "س",
          "چ",
          "پ",
          "ج",
          ...Array(pad).fill(""),
          ...dates,
        ].map((d, i) => {
          const events = items.filter((x) => x.date === d);
          return (
            <Tap
              key={i}
              style={{
                width: "14.28%",
                height: 44,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor:
                  d === selected ? purple : events.length ? chip : surface,
                borderRadius: 12,
              }}
              onPress={() => i >= 7 && d && select(d)}
            >
              <T
                c={d === selected ? surface : d === now ? purple : ink}
                b={d === now}
              >
                {i < 7 ? d : d ? num(+d.slice(-2)) : ""}
              </T>
              <View style={[row, { height: 6, gap: 2 }]}>
                {[0, 1, 2]
                  .filter((k) => events.some((x) => x.kind === k))
                  .map((k) => (
                    <View
                      key={k}
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 4,
                        backgroundColor: [red, green, "#ec9e35"][k],
                      }}
                    />
                  ))}
              </View>
            </Tap>
          );
        })}
      </View>
      {hint("قرمز هزینه  •  سبز درآمد  •  زرد انتقال")}
      <T b>
        {selected <= now ? "مانده روز" : "مانده پیش‌بینی‌شده"}{" "}
        {money(balance(p, null, selected, selected > now))}
      </T>
      {todayItems.length
        ? todayItems.map(transaction)
        : hint("رویدادی در این روز نیست.")}
      {short && (
        <T c={red}>
          احتمال کسری موجودی در {fa(short.date)} با پرداخت {short.title}
        </T>
      )}
    </>
  );
}
export function Calc({ apply, factor }) {
  const [raw, set] = useState(""),
    v = calculator(raw);
  return (
    <Card>
      <Field
        label="محاسبه با + − × ÷"
        value={fa(raw)}
        set={(s) => set(digits(s).replace(/−/g, "-"))}
        keyboardType="default"
      />
      <Choices
        items={["+", "-", "×", "÷", "۰۰۰", "پاک"]}
        set={(i) => set(i === 5 ? "" : raw + ["+", "-", "*", "/", "000"][i])}
      />
      <Btn soft onPress={() => v && v % factor === 0 && apply(v / factor)}>
        {v && v % factor === 0
          ? "اعمال " + num(v)
          : "عبارت و مبلغ کامل وارد کنید"}
      </Btn>
    </Card>
  );
}
export function toolsMenu(open, p) {
  return (
    <Card>
      {[
        [CalendarDays, "تقویم مالی"],
        [Wallet, "پاکت‌ها"],
        [Users, "تقسیم هزینه"],
        [Target, "فهرست خرید"],
        [Repeat, "اشتراک‌ها"],
        [Landmark, "تطبیق موجودی"],
        [FileDown, "ورود گروهی"],
        [ChartPie, "دسته‌ها"],
        [Trash2, "سطل زباله"],
        [Settings, "تنظیمات"],
      ].map(([I, title]) => (
        <Tap key={title} style={row} onPress={() => open(title)}>
          <Tile icon={I} size={36} />
          <T b style={grow}>
            {title}
          </T>
          <T c={muted}>‹</T>
        </Tap>
      ))}
    </Card>
  );
}
export function extraPanel({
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
}) {
  const envelopes = p.envelopes || [],
    trash = p.trash || [],
    wishes = p.wishes || [],
    splits = p.splits || [];
  const spent = (x) => sum(r.rows.filter((y) => !y.kind && y.cat === x.cat));
  const setList = (k, a) => {
    update({ [k]: a });
    close();
  };
  switch (sheet) {
    case "تقویم مالی":
      return <Calendar {...{ p, now, transaction, money }} />;
    case "دوره و برنامه":
      return (
        <>
          <T b>طول دوره</T>
          <Choices
            items={["ماه شمسی", "هفتگی", "دو هفته", "دلخواه"]}
            value={[0, 7, 14].includes(f.span) ? [0, 7, 14].indexOf(f.span) : 3}
            set={(i) => change("span", [0, 7, 14, 10][i])}
          />
          {f.span === 0 ? (
            field("payday", "روز شروع دوره شمسی • ۱ تا ۳۱", true)
          ) : (
            <>
              {field("span", "تعداد روز (تا ۹۰ روز)", true)}
              {field("anchor", "تاریخ شروع شمسی", false, false, {
                set: (v) => change("anchor", digits(v)),
              })}
            </>
          )}

          {amount("income", "درآمد هر دوره • صفر برای محاسبه از تراکنش‌ها")}
          {amount("buffer", "ذخیره احتیاطی جدا از اهداف")}
          {field("hours", "ساعت کار در دوره", true)}
          <T b>مبنای پیش‌بینی برنامه</T>
          <Choices
            items={["دوره جاری", "۳ دوره", "۶ دوره", "۱۲ دوره"]}
            value={[0, 3, 6, 12].indexOf(f.basis || 0)}
            set={(i) => change("basis", [0, 3, 6, 12][i])}
          />
          {hint(
            "میانگین دوره‌های کامل قبلی بدون تراکنش‌های استثنایی محاسبه می‌شود. اگر هیچ سابقه‌ای نباشد دوره جاری مبناست.",
          )}
          {submit(() => {
            if (f.span && (!valid(f.anchor) || f.span > 90))
              return msg("تاریخ یا طول دوره معتبر نیست");
            if (!f.payday || f.payday > 31) return msg("روز شروع را بررسی کن");
            update({
              span: f.span,
              anchor: f.anchor,
              payday: f.payday,
              basis: f.basis,
              income: f.income,
              buffer: f.buffer,
              hours: f.hours,
            });
            close();
          })}
        </>
      );
    case "دسته‌ها":
      return (
        <>
          {hint("دسته‌های جدید در فرم ثبت و گزارش‌ها در دسترس هستند.")}
          {(p.custom || []).map((x, i) => (
            <Btn key={i} soft onPress={() => form({ title: x, index: i })}>
              {x} • ویرایش
            </Btn>
          ))}
          {field("title", "نام دسته")}
          {submit(() => {
            const title = f.title?.trim();
            if (!title || cats.includes(title)) return msg("نام جدید وارد کن");
            const custom = [...(p.custom || [])];
            custom[f.index ?? custom.length] = title;
            setList("custom", custom);
          })}
        </>
      );
    case "پاکت‌ها":
      return (
        <>
          <Pair a="بودجه تخصیص‌نیافته" b={money(r.income - sum(envelopes))} />
          {hint(
            "پاکت‌ها سقف هزینهٔ دسته‌ها در هر دوره‌اند. این مبلغ دوباره از موجودی کسر نمی‌شود.",
          )}
          {envelopes.map((x) => {
            const v = spent(x),
              ratio = v / x.amount;
            return (
              <Tap key={x.id} onPress={() => open("پاکت", x)}>
                <Card>
                  <Pair
                    a={cats[x.cat]}
                    b={money(x.amount - v) + " باقی‌مانده"}
                    c={ratio >= 0.8 ? red : green}
                  />
                  <Bar value={ratio} c={ratio >= 0.8 ? red : purple} />
                  {hint(money(v) + " از " + money(x.amount))}
                </Card>
              </Tap>
            );
          })}
          <Btn onPress={() => open("پاکت", { id: id(), cat: 0 })}>
            پاکت جدید
          </Btn>
          {envelopes.length > 1 && (
            <Btn soft onPress={() => open("انتقال بودجه", { from: 0, to: 1 })}>
              انتقال بین پاکت‌ها
            </Btn>
          )}
          {!envelopes.length && r.income > 0 && (
            <Btn soft onPress={() => open("تقسیم درآمد", { base: r.income })}>
              تقسیم پیشنهادی درآمد
            </Btn>
          )}
        </>
      );
    case "تقسیم درآمد":
      return (
        <>
          {amount("base", "درآمد")}
          {hint(
            "۵۰٪ مسکن و ضروریات، ۳۰٪ تفریح، ۲۰٪ آزاد برای پس‌انداز. مبالغ بعداً قابل تغییرند.",
          )}
          {submit(() => {
            if (!f.base || envelopes.length) return msg("مبلغ را بررسی کن");
            update({
              envelopes: [2, 5].map((cat, i) => ({
                id: id(),
                cat,
                title: cats[cat],
                amount: Math.floor(f.base * [0.5, 0.3][i]),
              })),
            });
            open("پاکت‌ها");
          }, "ساخت پاکت‌ها")}
        </>
      );
    case "پاکت":
      return (
        <>
          {choices("cat", cats)}
          {amount("amount", "سقف دوره")}
          {submit(() => {
            if (
              !f.amount ||
              envelopes.some((x) => x.cat === f.cat && x.id !== f.id)
            )
              return msg("مبلغ یا دسته تکراری است");
            put("envelopes", { ...f, title: cats[f.cat] });
          })}
          {remove("envelopes")}
        </>
      );
    case "انتقال بودجه": {
      const labels = envelopes.map((x) => cats[x.cat]);
      return (
        <>
          <T>از</T>
          {choices("from", labels)}
          <T>به</T>
          {choices("to", labels)}
          {amount()}
          {submit(() => {
            if (
              !f.amount ||
              f.from === f.to ||
              envelopes[f.from].amount - spent(envelopes[f.from]) < f.amount
            )
              return msg("مانده یا مقصد معتبر نیست");
            setList(
              "envelopes",
              envelopes.map((x, i) => ({
                ...x,
                amount:
                  x.amount +
                  (i === f.from ? -f.amount : i === f.to ? f.amount : 0),
              })),
            );
          })}
        </>
      );
    }
    case "سطل زباله":
      return (
        <>
          {hint(
            "آخرین ۳۰ حذف در این فضا نگهداری می‌شود. حساب مرتبط را قبل از تراکنش بازیابی کن.",
          )}
          {trash.map((x, i) => (
            <Card key={i}>
              <Pair a={x.item.title} b={fa(x.date)} />
              <View style={row}>
                <Btn
                  style={grow}
                  onPress={() => {
                    if (
                      x.key === "entries" &&
                      [x.item.account, x.item.to]
                        .filter(Boolean)
                        .some((k) => !p.accounts.some((a) => a.id === k))
                    )
                      return msg("حساب مرتبط وجود ندارد");
                    update({
                      [x.key]: [
                        x.item,
                        ...(p[x.key] || []).filter((a) => a.id !== x.item.id),
                      ],
                      trash: trash.filter((y) => y !== x),
                    });
                    close();
                  }}
                >
                  بازگردانی
                </Btn>
                <Btn soft danger onPress={() => open("حذف همیشگی", { i })}>
                  حذف
                </Btn>
              </View>
            </Card>
          ))}
        </>
      );
    case "حذف همیشگی":
      return (
        <Btn
          danger
          onPress={() =>
            setList(
              "trash",
              trash.filter((_, i) => i !== f.i),
            )
          }
        >
          حذف قطعی از سطل زباله
        </Btn>
      );
    case "تطبیق موجودی": {
      const a = p.accounts.find((x) => x.id === f.account);
      const diff = (f.amount || 0) - (a ? balance(p, a.id, now) : 0);
      return (
        <>
          {account("account", "حساب")}
          {amount("amount", "مانده واقعی")}
          {a && <Pair a="اختلاف" b={money(diff)} />}
          {hint("اصلاحیه در گزارش درآمد یا هزینه حساب نمی‌شود.")}
          {submit(() => {
            if (!a || f.amount === undefined || !diff)
              return msg("حساب و موجودی متفاوت را وارد کن");
            put("entries", {
              ...entry(),
              title: "اصلاح مانده",
              kind: diff > 0 ? 1 : 0,
              cat: 7,
              amount: Math.abs(diff),
              account: a.id,
              adjust: true,
            });
          })}
          {p.entries.filter((x) => x.adjust).map(transaction)}
        </>
      );
    }
    case "فهرست خرید":
      return (
        <>
          {wishes.map((x) => (
            <Card key={x.id}>
              <Pair a={x.title} b={money(x.amount)} />
              {hint("پس از خرید، موجودی آزاد " + money(r.freeCash - x.amount))}
              <Btn soft onPress={() => open("خرید آینده", x)}>
                ویرایش و بررسی خرید
              </Btn>
            </Card>
          ))}
          <Btn
            onPress={() =>
              open("خرید آینده", { id: id(), created: Date.now(), wait: 0 })
            }
          >
            خرید جدید
          </Btn>
        </>
      );
    case "خرید آینده":
      return (
        <>
          {field("title", "نام کالا")}
          {amount()}
          {field("url", "لینک")}
          {choices("wait", ["بدون انتظار", "۲۴ ساعت", "۷۲ ساعت"])}
          {submit(() => {
            if (!f.title?.trim() || !f.amount)
              return msg("نام و قیمت را وارد کن");
            put("wishes", f);
          })}
          {wishes.some((x) => x.id === f.id) && (
            <Btn
              soft
              onPress={() => {
                if (Date.now() < f.created + [0, 24, 72][f.wait] * 3600000)
                  return msg("زمان انتظار تمام نشده");
                open("تراکنش", {
                  ...entry(),
                  amount: f.amount,
                  title: f.title,
                  cat: 3,
                  account: p.accounts[0].id,
                  unusual: true,
                });
              }}
            >
              ثبت هزینه خرید
            </Btn>
          )}
          {remove("wishes")}
        </>
      );
    case "اشتراک‌ها": {
      const a = p.entries.filter((x) => x.subscription);
      return (
        <>
          <Pair
            a="مجموع یک سال آینده"
            b={money(
              sum(
                range({ entries: a }, now, shift(now, 12, -1)).filter(
                  (x) => !x.cancelled,
                ),
              ),
            )}
          />
          {a.map(transaction)}
          <Btn
            onPress={() =>
              open("تراکنش", {
                ...entry(),
                cat: 7,
                subscription: true,
                manual: true,
                repeat: 3,
                account: p.accounts[0].id,
              })
            }
          >
            اشتراک جدید
          </Btn>
        </>
      );
    }
    case "تقسیم هزینه":
      return (
        <>
          {splits.map((x) => (
            <Btn key={x.id} soft onPress={() => open("دنگ", x)}>
              {x.title}
            </Btn>
          ))}
          <Btn onPress={() => open("دنگ", { id: id(), list: "", mode: 0 })}>
            گروه جدید
          </Btn>
        </>
      );
    case "دنگ": {
      const names = (f.list || "")
        .split(/[,،]/)
        .map((x) => x.trim())
        .filter(Boolean);
      let result;
      try {
        result = splitShares(
          names,
          names.map((_, i) => f["paid" + i] || 0),
          names.map((_, i) => (f.mode ? f["w" + i] || 0 : 1)),
        );
      } catch {}
      return (
        <>
          {field("title", "عنوان گروه")}
          {field("list", "نام اعضا با ویرگول")}
          {choices("mode", ["سهم مساوی", "وزن یا درصد"])}
          {names.map((x, i) => (
            <View key={i}>
              {amount("paid" + i, "پرداخت " + x)}
              {!!f.mode && field("w" + i, "وزن سهم " + x, true)}
            </View>
          ))}
          {result && (
            <>
              <Pair a="مجموع" b={money(result.total)} />
              {result.people.map((x, i) => (
                <Pair key={i} a={"سهم " + x.name} b={money(x.share)} />
              ))}
              {result.moves.map((x, i) => (
                <Pair key={i} a={x.from + " به " + x.to} b={money(x.amount)} />
              ))}
              <Btn
                soft
                onPress={() =>
                  Share.share({
                    message:
                      result.moves
                        .map(
                          (x) => x.from + " به " + x.to + " " + money(x.amount),
                        )
                        .join("\n") || "تسویه شد",
                  })
                }
              >
                اشتراک تسویه
              </Btn>
            </>
          )}
          {submit(() => {
            if (
              !f.title ||
              !result ||
              names.length < 2 ||
              new Set(names).size !== names.length
            )
              return msg("اعضا و مبلغ را بررسی کن");
            put("splits", f);
          })}
          {remove("splits")}
        </>
      );
    }
    case "ورود گروهی": {
      return (
        <>
          {hint(
            "CSV یا Excel با سطر عنوان، سپس تاریخ شمسی، عنوان، نوع (درآمد یا هزینه)، دسته و مبلغ به " +
              unit +
              " • حداکثر ۵۰۰ ردیف. یا هر پیام بانکی را در یک خط بنویس.",
          )}
          {account("account", "حساب مقصد ثبت")}
          {field("sms", "پیام‌ها بدون اطلاعات حساس", false, false, {
            multiline: true,
          })}
          {submit(async () => {
            if (!f.account) return msg("حساب را انتخاب کن");
            const rows = f.sms
              ? f.sms.split("\n").map((s) => {
                  const m = parseMessage(s);
                  return m
                    ? [
                        now,
                        "پیام بانکی",
                        m.kind ? "درآمد" : "هزینه",
                        "سایر",
                        m.amount * factor,
                      ]
                    : [];
                })
              : await api.spreadsheet();
            const entries = [];
            for (const row of rows) {
              const [date, title, kind, cat, value] = row.map((x) =>
                digits(String(x)).trim(),
              );
              const amount = Number(value?.replace(/[٬,]/g, "")) / factor;
              if (
                !valid(date) ||
                !title ||
                !["درآمد", "هزینه"].includes(kind) ||
                !Number.isSafeInteger(amount) ||
                amount <= 0
              )
                continue;
              const k = kind === "درآمد" ? 1 : 0;
              if (
                [...p.entries, ...entries].some(
                  (x) =>
                    x.account === f.account &&
                    x.kind === k &&
                    x.date === date &&
                    x.amount === amount &&
                    x.title === title,
                )
              )
                continue;
              entries.push({
                ...entry(),
                date,
                title,
                kind: k,
                amount,
                cat: cats.includes(cat) ? cats.indexOf(cat) : 7,
                account: f.account,
              });
            }
            open("پیش‌نمایش ورود", {
              entries,
              skip: rows.length - entries.length,
            });
          }, "بررسی ردیف‌ها")}
        </>
      );
    }
    case "پیش‌نمایش ورود":
      return (
        <>
          {hint(num(f.skip) + " ردیف تکراری یا نامعتبر کنار گذاشته شد.")}
          {!!f.entries.length && (
            <Btn
              onPress={() => setList("entries", [...f.entries, ...p.entries])}
            >
              ثبت {num(f.entries.length)} تراکنش
            </Btn>
          )}
          {f.entries.map((x) => (
            <Pair
              key={x.id}
              a={fa(x.date) + " " + x.title}
              b={money(x.amount * (x.kind ? 1 : -1))}
            />
          ))}
        </>
      );
  }
}
