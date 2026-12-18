import { shift, today } from "./engine";
import {
  Utensils,
  Car,
  House,
  ShoppingBag,
  HeartPulse,
  Ticket,
  GraduationCap,
  Receipt,
  Briefcase,
  Coins,
  Gift,
  ArrowLeftRight,
  Landmark,
} from "lucide-react-native";
export const cats = [
  "خوراک",
  "رفت‌وآمد",
  "مسکن",
  "خرید",
  "سلامت",
  "تفریح",
  "آموزش",
  "سایر",
  "حقوق",
  "سرمایه",
  "هدیه",
  "انتقال",
  "قسط",
];
export const icons = [
  Utensils,
  Car,
  House,
  ShoppingBag,
  HeartPulse,
  Ticket,
  GraduationCap,
  Receipt,
  Briefcase,
  Coins,
  Gift,
  ArrowLeftRight,
  Landmark,
];
export const colors = [
  "#e28129",
  "#377acf",
  "#8362dc",
  "#da588b",
  "#d34959",
  "#a252cf",
  "#168a8d",
  "#586580",
  "#008568",
  "#bb8426",
  "#db647f",
  "#5944d9",
  "#4777b7",
];
export const kinds = ["هزینه", "درآمد", "انتقال"];
export const frequency = ["یک‌بار", "روزانه", "هفتگی", "ماهانه", "سالانه"];
export const types = ["بانکی", "نقدی", "پس‌انداز", "اعتباری", "کیف دیجیتال"];
export const id = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
export const entry = () => ({
  id: id(),
  title: "",
  date: today(),
  amount: 0,
  kind: 0,
  cat: 0,
  repeat: 0,
  count: 0,
  priority: 3,
  min: 0,
  flex: 50,
  lock: false,
  note: "",
});
export const profile = (title) => ({
  title,
  id: id(),
  income: 0,
  plan: 1,
  accounts: [{ id: id(), title: "کیف پول", amount: 0, type: 1 }],
  goals: [],
  entries: [],
  assets: [],
});
export function demo() {
  const p = profile("آرمان • نمونه");
  p.accounts = [
    { title: "بانک ملت", id: "a", amount: 4675000, type: 0 },
    { title: "کیف پول", id: "b", amount: 2000000, type: 1 },
  ];
  const now = today(),
    start = now.slice(0, 8) + "01";
  p.entries = [
    ["ناهار با دوستان", 385000, 0, now],
    ["تاکسی اینترنتی", 115000, 1, now],
    ["خرید سوپرمارکت", 675000, 3, now],
    ["باشگاه ورزشی", 2000000, 5, start, 3],
    ["اجاره خانه", 12000000, 2, start, 3],
    ["حقوق ماهانه", 55000000, 8, start, 3],
  ].map(([title, amount, cat, date, repeat = 0]) => ({
    ...entry(),
    account: "a",
    kind: cat === 8 ? 1 : 0,
    cat,
    title,
    amount,
    date,
    repeat,
    lock: cat === 2,
  }));
  p.goals = [
    {
      id: id(),
      title: "سفر به کیش",
      amount: 30000000,
      saved: 19500000,
      priority: 3,
      inflation: 0,
      date: shift(now, 3),
      duration: 3,
    },
  ];
  return p;
}
