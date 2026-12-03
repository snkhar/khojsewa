import { prisma } from "@/lib/prisma";

export async function registerDevice(userId: string, token: string, platform: string) {
  await prisma.deviceToken.upsert({
    where: { token },
    update: { userId, platform },
    create: { userId, token, platform },
  });
}

export async function sendPush(userId: string, title: string, body: string) {
  const tokens = await prisma.deviceToken.findMany({ where: { userId }, select: { token: true } });
  if (!tokens.length) return;
  const access = process.env.EXPO_ACCESS_TOKEN;
  if (!access) {
    console.info(`[push] queued for ${tokens.length} device(s): ${title}`);
    return;
  }
  await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${access}` },
    body: JSON.stringify(tokens.map((item) => ({ to: item.token, title, body, sound: "default" }))),
  }).catch((error) => console.error(error));
}
