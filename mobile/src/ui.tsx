import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type ViewStyle } from "react-native";
import { theme } from "./theme";

export function BrandMark({ size = 44 }: { size?: number }) {
  return <Image source={require("../assets/icon.png")} accessibilityIgnoresInvertColors style={{ width: size, height: size, borderRadius: Math.round(size * 0.22) }} />;
}

export function Title({ children }: { children: string }) {
  return <Text style={styles.h1}>{children}</Text>;
}

export function Section({ children }: { children: string }) {
  return <Text style={styles.h2}>{children}</Text>;
}

export function Muted({ children }: { children: string }) {
  return <Text style={styles.muted}>{children}</Text>;
}

export function Note({ kind, children }: { kind: "error" | "ok" | "muted"; children: string }) {
  return <Text style={kind === "error" ? styles.error : kind === "ok" ? styles.ok : styles.muted}>{children}</Text>;
}

export function Btn({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable style={[styles.button, disabled && styles.disabled]} disabled={disabled} onPress={onPress}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

export function BtnSecondary({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable style={[styles.secondary, disabled && styles.disabled]} disabled={disabled} onPress={onPress}>
      <Text style={styles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

export function Field({ value, onChange, placeholder, keyboard, secure, multiline, hint, maxLength, locale }: { value: string; onChange: (value: string) => void; placeholder: string; keyboard?: "default" | "numeric" | "email-address" | "phone-pad"; secure?: boolean; multiline?: boolean; hint?: string; maxLength?: number; locale?: "ne" | "en" }) {
  const [shown, setShown] = useState(false);
  const reveal = locale === "ne" ? "देखाउनुहोस्" : "Show";
  const hide = locale === "ne" ? "लुकाउनुहोस्" : "Hide";
  return (
    <View style={styles.fieldWrap}>
      <View>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={theme.muted}
          keyboardType={keyboard || "default"}
          secureTextEntry={Boolean(secure) && !shown}
          autoCapitalize={keyboard === "email-address" || secure ? "none" : "sentences"}
          autoCorrect={false}
          multiline={multiline}
          maxLength={maxLength}
          style={[styles.input, multiline && styles.area, secure && styles.secret]}
        />
        {secure ? (
          <Pressable accessibilityRole="button" accessibilityLabel={shown ? hide : reveal} onPress={() => setShown((current) => !current)} style={styles.eye}>
            <Text style={styles.eyeMark}>{shown ? "🙈" : "👁"}</Text>
          </Pressable>
        ) : null}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable style={[styles.chip, on && styles.chipOn]} onPress={onPress}>
      <Text style={on ? styles.chipTextOn : styles.chipText}>{label}</Text>
    </Pressable>
  );
}

export function Back({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.back} onPress={onPress}>
      <Text style={styles.backText}>{label}</Text>
    </Pressable>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={theme.brand} />
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.cardTitle}>{title}</Text>
      {hint ? <Text style={styles.muted}>{hint}</Text> : null}
    </View>
  );
}

export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.skeleton, style]} />;
}

export function PropertyCard({
  title,
  price,
  place,
  meta,
  cover,
  sponsored,
  featured,
  saved,
  saveLabel,
  onPress,
  onFavorite,
}: {
  title: string;
  price: string;
  place?: string;
  meta?: string;
  cover?: string;
  sponsored?: string;
  featured?: string;
  saved?: boolean;
  saveLabel?: string;
  onPress: () => void;
  onFavorite?: () => void;
}) {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.frame}>
        <Cover uri={cover} />
        {sponsored ? <Text style={styles.badge}>{sponsored}</Text> : null}
        {featured ? <Text style={[styles.badge, styles.featureBadge]}>{featured}</Text> : null}
        {onFavorite ? (
          <Pressable style={styles.heart} onPress={onFavorite} accessibilityRole="button" accessibilityLabel={saveLabel}>
            <Text style={[styles.heartMark, saved && styles.heartOn]}>{saved ? "♥" : "♡"}</Text>
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.price}>{price}</Text>
      <Text style={styles.cardTitle} numberOfLines={2}>{title}</Text>
      {place ? <Text style={styles.muted} numberOfLines={1}>{place}</Text> : null}
      {meta ? <Text style={styles.meta} numberOfLines={1}>{meta}</Text> : null}
    </Pressable>
  );
}

function Cover({ uri }: { uri?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  if (!uri || failed) return <View style={styles.photo} />;
  return <Image source={{ uri }} style={styles.photo} resizeMode="cover" onError={() => setFailed(true)} />;
}

const styles = StyleSheet.create({
  h1: { fontSize: 28, lineHeight: 34, fontWeight: "800", color: theme.ink },
  h2: { marginTop: 8, fontSize: 18, lineHeight: 24, fontWeight: "800", color: theme.ink },
  muted: { color: theme.muted, lineHeight: 20 },
  meta: { color: theme.brand, fontSize: 13, fontWeight: "700" },
  error: { color: theme.danger, lineHeight: 20 },
  ok: { color: theme.ok, lineHeight: 20 },
  button: { backgroundColor: theme.brand, borderRadius: 999, minHeight: theme.touch, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  buttonText: { color: theme.brandInk, fontWeight: "700" },
  secondary: { borderWidth: 1, borderColor: theme.line, borderRadius: 999, minHeight: theme.touch, paddingHorizontal: 16, alignItems: "center", justifyContent: "center", backgroundColor: theme.card },
  secondaryText: { color: theme.ink, fontWeight: "700" },
  disabled: { opacity: 0.55 },
  fieldWrap: { gap: 4 },
  input: { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.line, borderRadius: 14, paddingHorizontal: 14, minHeight: theme.touch, color: theme.ink },
  secret: { paddingRight: 52 },
  eye: { position: "absolute", right: 4, top: 4, width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  eyeMark: { fontSize: 18 },
  hint: { color: theme.muted, fontSize: 12, lineHeight: 16 },
  area: { minHeight: 96, paddingVertical: 12, textAlignVertical: "top" },
  chip: { borderRadius: 999, minHeight: 36, paddingHorizontal: 14, alignItems: "center", justifyContent: "center", backgroundColor: theme.card, borderWidth: 1, borderColor: theme.line },
  chipOn: { backgroundColor: theme.brand, borderColor: theme.brand },
  chipText: { color: theme.ink, fontWeight: "600" },
  chipTextOn: { color: theme.brandInk, fontWeight: "700" },
  back: { alignSelf: "flex-start", minHeight: theme.touch, justifyContent: "center", paddingRight: 12 },
  backText: { color: theme.brand, fontWeight: "800" },
  loading: { paddingVertical: 24, alignItems: "center", gap: 8 },
  empty: { backgroundColor: theme.card, borderRadius: theme.radius, borderWidth: 1, borderColor: theme.line, padding: 16, gap: 6 },
  skeleton: { backgroundColor: theme.line, borderRadius: 16, height: 92 },
  card: { backgroundColor: theme.card, borderRadius: theme.radius, borderWidth: 1, borderColor: theme.line, padding: 10, gap: 4, marginBottom: 12 },
  frame: { width: "100%", aspectRatio: 4 / 3, borderRadius: 14, overflow: "hidden", backgroundColor: theme.line },
  photo: { width: "100%", height: "100%" },
  badge: { position: "absolute", left: 8, top: 8, backgroundColor: theme.accent, color: theme.accentInk, overflow: "hidden", borderRadius: 99, paddingHorizontal: 8, paddingVertical: 4, fontSize: 12, fontWeight: "800" },
  featureBadge: { top: 36 },
  heart: { position: "absolute", right: 8, top: 8, width: theme.touch, height: theme.touch, borderRadius: 22, backgroundColor: theme.card, alignItems: "center", justifyContent: "center" },
  heartMark: { fontSize: 22, color: theme.ink },
  heartOn: { color: theme.heart },
  price: { color: theme.brand, fontSize: 18, fontWeight: "800" },
  cardTitle: { fontSize: 16, lineHeight: 22, fontWeight: "700", color: theme.ink },
});
