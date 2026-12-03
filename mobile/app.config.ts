import type { ConfigContext, ExpoConfig } from "expo/config";
import appJson from "./app.json";

export default ({ config }: ConfigContext): ExpoConfig => {
  const profile = process.env.EAS_BUILD_PROFILE;
  const release = profile === "preview" || profile === "production";
  const expo = appJson.expo as unknown as ExpoConfig;
  const plugins = (expo.plugins ?? []).map((plugin) => {
    if (Array.isArray(plugin) && plugin[0] === "expo-notifications") {
      const options = typeof plugin[1] === "object" && plugin[1] ? plugin[1] : {};
      return ["expo-notifications", { ...options, mode: release ? "production" : "development" }] as [string, Record<string, unknown>];
    }
    return plugin;
  });
  return { ...config, ...expo, plugins };
};
