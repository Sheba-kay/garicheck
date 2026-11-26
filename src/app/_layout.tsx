import { Stack } from "expo-router";

import { ObdProvider } from "@/obd";

export default function RootLayout() {
  return (
    <ObdProvider>
      <Stack />
    </ObdProvider>
  );
}
