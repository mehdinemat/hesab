import { Platform } from "react-native";
import Storage from "@react-native-async-storage/async-storage";
import * as Secure from "expo-secure-store";
import * as Crypto from "expo-crypto";
import * as Auth from "expo-local-authentication";
import * as Files from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as Print from "expo-print";
import * as Picker from "expo-document-picker";
import nacl from "tweetnacl";
import {
  decodeBase64,
  encodeBase64,
  decodeUTF8,
  encodeUTF8,
} from "tweetnacl-util";
import { dateOf, range, shift, today } from "./engine";
export const web = Platform.OS === "web";
const name = "hesab-v1";
let queue = Promise.resolve();
async function key() {
  let k = await Secure.getItemAsync(name);
  if (!k) {
    k = encodeBase64(Crypto.getRandomBytes(32));
    await Secure.setItemAsync(name, k);
  }
  return decodeBase64(k);
}
export async function read() {
  const raw = await Storage.getItem(name);
  if (!raw) return null;
  if (web) return JSON.parse(raw);
  const [n, c] = raw.split(".");
  const data = nacl.secretbox.open(
    decodeBase64(c),
    decodeBase64(n),
    await key(),
  );
  if (!data) throw Error();
  return JSON.parse(encodeUTF8(data));
}
export function save(data) {
  queue = queue
    .catch(() => {})
    .then(async () => {
      let raw = JSON.stringify(data);
      if (!web) {
        const nonce = Crypto.getRandomBytes(24);
        raw =
          encodeBase64(nonce) +
          "." +
          encodeBase64(nacl.secretbox(decodeUTF8(raw), nonce, await key()));
      }
      await Storage.setItem(name, raw);
    });
  return queue;
}
export async function unlock() {
  if (web || !(await Auth.isEnrolledAsync())) return false;
  return (await Auth.authenticateAsync({ promptMessage: "ورود به حساب" }))
    .success;
}
export async function remind(profiles) {
  if (web) throw Error();
  const N = require("expo-notifications");
  if (Platform.OS === "android")
    await N.setNotificationChannelAsync("payments", {
      name: "سررسیدها",
      importance: N.AndroidImportance.DEFAULT,
    });
  if (!(await N.requestPermissionsAsync()).granted) throw Error();
  const dates = profiles.flatMap((p) =>
    range(p, today(), shift(today(), 12))
      .filter((x) => x.repeat >= 3 || x.debt || x.alert)
      .map((x) => x.date),
  );
  await N.cancelAllScheduledNotificationsAsync();
  for (const d of [...new Set(dates)].sort().slice(0, 50)) {
    const date = dateOf(d);
    date.setHours(9);
    if (date > new Date())
      await N.scheduleNotificationAsync({
        content: { title: "حساب", body: "سررسیدهای امروز را بررسی کنید." },
        trigger: {
          type: N.SchedulableTriggerInputTypes.DATE,
          date,
          channelId: "payments",
        },
      });
  }
}
async function output(file, raw, base64 = false) {
  if (web) {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([base64 ? decodeBase64(raw) : raw]));
    a.download = file;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return;
  }
  let path = Files.cacheDirectory + file;
  await Files.writeAsStringAsync(path, raw, {
    encoding: base64 ? "base64" : "utf8",
  });
  await Sharing.shareAsync(path);
}
export function backup(data) {
  return output("hesab.json", JSON.stringify(data));
}
export async function restore() {
  const r = await Picker.getDocumentAsync({ type: "application/json" });
  if (r.canceled) return;
  const file = r.assets[0];
  return JSON.parse(
    web ? await file.file.text() : await Files.readAsStringAsync(file.uri),
  );
}
export async function exportRows(rows, pdf) {
  if (!pdf) {
    const X = require("xlsx"),
      book = X.utils.book_new();
    X.utils.book_append_sheet(book, X.utils.aoa_to_sheet(rows), "Hesab");
    return output(
      "hesab.xlsx",
      X.write(book, { type: "base64", bookType: "xlsx" }),
      true,
    );
  }
  const html =
    '<html dir="rtl"><meta charset="utf-8"><style>body{font-family:sans-serif;padding:24px}td{padding:10px;border-bottom:1px solid #ddd}</style><h2>گزارش حساب</h2><table>' +
    rows
      .map(
        (r) =>
          "<tr>" +
          r
            .map(
              (x) =>
                "<td>" +
                String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;") +
                "</td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</table></html>";
  if (web) {
    const w = window.open();
    w.document.write(html);
    w.document.close();
    w.print();
    return;
  }
  await Sharing.shareAsync((await Print.printToFileAsync({ html })).uri);
}
