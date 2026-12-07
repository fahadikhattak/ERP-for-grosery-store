import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.iqtratraders.erp",
  appName: "iQra Traders",
  webDir: "out",
  // Serve the bundled static build; no remote server needed (works offline).
  server: {
    androidScheme: "https",
  },
};

export default config;
