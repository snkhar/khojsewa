export function videoLabelKey(kind: "promo" | "style" | "contact", value: string | null | undefined) {
  if (!value) return "";
  if (kind === "promo" && value.startsWith("promo:")) return `video.promo.${value.slice(6)}`;
  const styles = ["showcase", "business", "social", "other"];
  const contacts = ["phone", "email", "whatsapp"];
  if (kind === "style" && styles.includes(value)) return `video.style.${value}`;
  if (kind === "contact" && contacts.includes(value)) return `video.contact.${value}`;
  return "";
}
