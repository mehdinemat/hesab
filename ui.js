import React from "react";
import { Text, View, Pressable, TextInput } from "react-native";
import Svg, {
  Path,
  Circle,
  Defs,
  LinearGradient,
  Stop,
  Rect,
} from "react-native-svg";
import { ChevronLeft } from "lucide-react-native";
export let ink, muted, purple, green, red, line, pale, surface, chip, night;
export function palette(dark, accent = 0) {
  night = dark;
  [ink, muted, green, red, line, pale, surface, chip] = dark
    ? [
        "#f3f4ff",
        "#b5bfd9",
        "#61dfb3",
        "#ff8899",
        "#30394d",
        "#0f1523",
        "#1b2335",
        "#2b344c",
      ]
    : [
        "#1b233f",
        "#68738c",
        "#008568",
        "#c43c53",
        "#e8ebf3",
        "#f4f5fb",
        "#ffffff",
        "#edf0f7",
      ];
  purple = (
    dark ? ["#ad9cff", "#53d5bd", "#87b7ff"] : ["#5944d9", "#00766e", "#205cc2"]
  )[accent];
}
palette(false);
export const row = {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  between = { ...row, justifyContent: "space-between" },
  grow = { flex: 1 };
export const fa = (n) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
export const digits = (s) =>
  s.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16));
export const num = (n) =>
  fa(Math.round(n).toLocaleString("en-US").replace(/,/g, "٬"));
export function T({ children, c = ink, b, s = 14, style, ...props }) {
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: b ? "bold" : "regular",
          fontSize: s,
          color: c,
          textAlign: "right",
          writingDirection: "rtl",
          lineHeight: Math.round(s * 1.75),
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Tap({ onPress, children, style, ...props }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [style, pressed && { opacity: 0.65 }]}
      {...props}
    >
      {children}
    </Pressable>
  );
}
export function Tile({ icon: I, c = purple, size = 44, bg }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.36,
        backgroundColor: bg || c + "16",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <I size={size * 0.5} color={c} />
    </View>
  );
}
export function Card({ children, style }) {
  return (
    <View
      style={[
        {
          backgroundColor: surface,
          borderRadius: 22,
          borderWidth: 1,
          borderColor: line,
          padding: 16,
          gap: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Btn({ children, onPress, soft, danger, style }) {
  let c = danger ? red : purple;
  return (
    <Tap
      onPress={onPress}
      style={[
        {
          borderRadius: 15,
          backgroundColor: soft ? c + "12" : c,
          padding: 12,
          alignItems: "center",
        },
        style,
      ]}
    >
      <T b c={soft ? c : night ? pale : "white"}>
        {children}
      </T>
    </Tap>
  );
}
export function Head({ children, action, onPress }) {
  return (
    <View style={[between, { marginTop: 6 }]}>
      <T b s={17}>
        {children}
      </T>
      {action && (
        <Tap onPress={onPress} style={[row, { gap: 2 }]}>
          <T b c={purple} s={13}>
            {action}
          </T>
          <ChevronLeft color={purple} size={16} />
        </Tap>
      )}
    </View>
  );
}
export function Field({ label, value, set, numeric, style, ...props }) {
  return (
    <View style={[{ gap: 5 }, style]}>
      <T b s={13}>
        {label}
      </T>
      <TextInput
        style={{
          borderWidth: 1,
          borderColor: line,
          borderRadius: 14,
          backgroundColor: surface,
          paddingHorizontal: 14,
          height: 51,
          fontFamily: "regular",
          fontSize: 16,
          textAlign: "right",
          color: ink,
        }}
        value={numeric ? (value ? num(value) : "") : String(value ?? "")}
        placeholder={numeric ? "۰" : undefined}
        onChangeText={(s) =>
          set(
            numeric
              ? Number(
                  digits(s)
                    .replace(/[^0-9]/g, "")
                    .slice(0, 14),
                )
              : s,
          )
        }
        keyboardType={numeric ? "number-pad" : "default"}
        placeholderTextColor="#9199ac"
        {...props}
      />
    </View>
  );
}
export function Choices({ items, value, set }) {
  return (
    <View style={[row, { flexWrap: "wrap", gap: 7 }]}>
      {items.map((x, i) => (
        <Tap
          key={i}
          onPress={() => set(i)}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 13,
            borderRadius: 13,
            backgroundColor: value === i ? purple : chip,
          }}
        >
          <T
            s={13}
            b={i === value}
            c={i === value ? (night ? pale : "white") : ink}
          >
            {x}
          </T>
        </Tap>
      ))}
    </View>
  );
}
export function Bar({ value, c = purple }) {
  return (
    <View
      style={{
        height: 8,
        borderRadius: 8,
        backgroundColor: line,
        alignItems: "flex-end",
      }}
    >
      <View
        style={{
          height: 8,
          borderRadius: 8,
          width: Math.min(100, Math.max(0, value * 100)) + "%",
          backgroundColor: c,
        }}
      />
    </View>
  );
}
export function Landscape() {
  return (
    <Svg
      style={{ position: "absolute", top: 0, left: 0 }}
      width="100%"
      height="100%"
      viewBox="0 0 360 204"
      preserveAspectRatio="none"
    >
      <Defs>
        <LinearGradient id="sky" x1="0" y1="1" x2="1" y2="0">
          <Stop stopColor="#9971ff" />
          <Stop offset="1" stopColor="#4432bb" />
        </LinearGradient>
        <LinearGradient id="rock" x1="0" y1="0" x2="0" y2="1">
          <Stop stopColor="#4534ba" />
          <Stop offset="1" stopColor="#312694" />
        </LinearGradient>
      </Defs>
      <Rect width="360" height="204" fill="url(#sky)" />
      <Circle cx="62" cy="66" r="42" fill="#ffebdf" opacity=".09" />
      <Circle cx="62" cy="66" r="30" fill="#ffebdf" opacity=".15" />
      <Circle cx="62" cy="66" r="21" fill="#ffe1b7" />
      {[
        [23, 24],
        [92, 35],
        [134, 22],
        [110, 64],
        [42, 41],
        [160, 57],
        [15, 67],
      ].map(([x, y], i) => (
        <Path
          key={x}
          transform={
            "translate(" +
            x +
            " " +
            y +
            ") scale(" +
            (i % 2 ? 0.45 : 0.75) +
            ")"
          }
          d="M0 -5L1 -1L5 0L1 1L0 5L-1 1L-5 0L-1 -1Z"
          fill="white"
        />
      ))}
      <Path
        fill="#b59aff"
        d="M0 82L25 70L55 89L83 69L97 79L110 76L159 107L210 124H0Z"
      />
      <Path fill="#8162e3" d="M0 70L35 93L76 102L128 85L191 121H0Z" />
      <Path fill="#6047cf" d="M0 107L34 99L85 112L164 97L231 135H0Z" />
      <Path fill="url(#rock)" d="M0 85Q42 116 98 116T198 120T360 105V204H0Z" />
      {[1, 10, 22, 31, 39, 55, 67, 74, 85, 103].map((x, i) => (
        <Path
          key={x}
          fill="#4332b5"
          transform={
            "translate(" +
            x +
            " " +
            (94 + x * 0.32) +
            ") scale(" +
            (1.4 - x * 0.01 + (i % 2) * 0.45) +
            ")"
          }
          d="M0 -22L-4 -13H-2L-6 -6H-3L-7 1H7L3 -6H6L2 -13H4Z"
        />
      ))}
    </Svg>
  );
}
