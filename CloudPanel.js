import React, { useState } from "react";
import { T, Field, Btn, Choices, muted, purple } from "./ui";
import { id } from "./data";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL,
  key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export default function CloudPanel({ p, update, load }) {
  const [email, user] = useState(""),
    [password, pass] = useState(""),
    [token, session] = useState(""),
    [room, select] = useState(p.cloud?.room || ""),
    [person, invite] = useState(""),
    [role, choose] = useState(0),
    [text, note] = useState(""),
    [busy, wait] = useState(false);
  if (!url || !key)
    return (
      <T>
        اتصال ابری فعال نشده است. برای راه‌اندازی، تنظیمات Supabase را مطابق
        راهنمای پروژه وارد کنید. داده‌های این دستگاه محلی می‌مانند.
      </T>
    );
  async function request(route, body) {
    const res = await fetch(url + route, {
      method: "POST",
      headers: {
        apikey: key,
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify(body),
    });
    const value = await res.json();
    if (!res.ok) throw Error(value.message || "");
    return value;
  }
  async function run(action) {
    if (busy) return;
    wait(true);
    note("در حال ارتباط…");
    try {
      if (action === "login" || action === "signup") {
        const result = await request(
          "/auth/v1/" +
            (action === "login" ? "token?grant_type=password" : "signup"),
          { email: email.trim(), password },
        );
        if (!result.access_token)
          return note("ایمیل را تأیید کنید و وارد شوید.");
        session(result.access_token);
        pass("");
        note("وارد شدید.");
        return;
      }
      const { cloud, ...content } = p;
      const data = await request("/rest/v1/rpc/hesab_sync", {
        action,
        room: action === "create" ? null : room.trim(),
        ...(["create", "write"].includes(action)
          ? { content, expected: cloud?.revision }
          : {}),
        ...(action === "grant"
          ? {
              person,
              permission: ["viewer", "editor", "admin", "remove"][role],
            }
          : {}),
      });
      if (action === "read") {
        load({
          ...data.payload,
          id: id(),
          cloud: { room: data.room, revision: data.revision },
        });
        return;
      }
      if (action !== "grant") {
        update({ cloud: data });
        select(data.room);
      }
      note("انجام شد.");
    } catch (e) {
      note(
        e.message.includes("Revision mismatch")
          ? "نسخه جدیدتری موجود است. آن را به‌صورت فضای جدا دریافت کنید."
          : "اتصال، حساب و سطح دسترسی را بررسی کنید.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <T c={purple}>{text}</T>
      {!token ? (
        <>
          <Field label="ایمیل" value={email} set={user} autoCapitalize="none" />
          <Field label="رمز عبور" secureTextEntry value={password} set={pass} />
          <Btn onPress={() => run("login")}>ورود</Btn>
          <Btn soft onPress={() => run("signup")}>
            ثبت‌نام
          </Btn>
        </>
      ) : (
        <>
          <T c={muted}>
            ارسال، همه اطلاعات فضای فعلی را در سرور ذخیره می‌کند. با بستن این
            صفحه نشست محلی پایان می‌یابد.
          </T>
          {p.cloud ? (
            <>
              <T selectable>{p.cloud.room}</T>
              {room === p.cloud.room && (
                <Btn onPress={() => run("write")}>ارسال تغییرات</Btn>
              )}
            </>
          ) : (
            <Btn onPress={() => run("create")}>ساخت نسخه ابری از این فضا</Btn>
          )}
          <Field label="شناسه فضای ابری" value={room} set={select} />
          <Btn soft onPress={() => run("read")}>
            دریافت در فضای محلی جدید
          </Btn>
          <Field
            label="ایمیل عضو تأییدشده"
            value={person}
            set={invite}
            autoCapitalize="none"
          />
          <Choices
            items={["مشاهده", "ویرایش", "مدیر", "لغو دسترسی"]}
            value={role}
            set={choose}
          />
          <Btn soft onPress={() => run("grant")}>
            اعمال دسترسی برای شناسه بالا
          </Btn>
        </>
      )}
    </>
  );
}
