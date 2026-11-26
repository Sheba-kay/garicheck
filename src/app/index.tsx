// TEMPORARY check screen for spec 0001 (build plan task 5). Proves the full path
// (simulator → service → parser → useObd) on the emulator. Feature 3 replaces it.

import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from "react-native";

import { ScenarioPicker } from "@/components/ScenarioPicker";
import { SimulatedBadge } from "@/components/SimulatedBadge";
import { AdapterError, useObd, type Dtc, type Reading } from "@/obd";

type Row = { label: string; value: string };

const NOT_AVAILABLE = "not available on this car";

function show<T>(reading: Reading<T>, format: (value: T) => string): string {
  return reading.available ? format(reading.value) : NOT_AVAILABLE;
}

const codes = (list: Dtc[]) =>
  list.length === 0
    ? "none"
    : list.map((d) => (d.manufacturerSpecific ? `${d.code} (make specific)` : d.code)).join(", ");

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function Index() {
  const { status, connect, disconnect, service } = useObd();
  const dark = useColorScheme() === "dark";
  const colors = dark ? darkColors : lightColors;
  const [rows, setRows] = useState<Row[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await task();
    } catch (error) {
      setMessage(error instanceof AdapterError ? `${error.code}: ${error.message}` : String(error));
    } finally {
      setBusy(false);
    }
  };

  const readAll = () =>
    run(async () => {
      setRows([]);
      const mil = await service.readMilAndCounts();
      const stored = await service.readStoredCodes();
      const pending = await service.readPendingCodes();
      const readiness = await service.readReadiness();
      const distance = await service.readDistanceSinceClearedKm();
      const coolant = await service.readCoolantC();
      const voltage = await service.readVoltage();
      setRows([
        { label: "Check engine light", value: show(mil, (m) => `${m.mil ? "ON" : "off"} (${m.storedCount} stored)`) },
        { label: "Stored codes", value: show(stored, codes) },
        { label: "Pending codes", value: show(pending, codes) },
        {
          label: "Readiness",
          value: show(readiness, (list) => list.map((m) => `${m.name}: ${m.ready ? "ready" : "NOT ready"}`).join("\n")),
        },
        { label: "Distance since cleared", value: show(distance, (km) => `${km} km`) },
        { label: "Coolant", value: show(coolant, (c) => `${c} °C`) },
        { label: "Battery voltage", value: show(voltage, (v) => `${v.toFixed(1)} V`) },
      ]);
    });

  const startingCheck = () =>
    run(async () => {
      const samples: number[] = [];
      for (let i = 0; i < 10; i++) {
        const reading = await service.readVoltage();
        if (reading.available) samples.push(reading.value);
        await wait(200);
      }
      setRows([
        { label: "Voltage samples", value: samples.map((v) => v.toFixed(1)).join(", ") || NOT_AVAILABLE },
        { label: "Lowest (approx.)", value: samples.length ? `${Math.min(...samples).toFixed(1)} V` : NOT_AVAILABLE },
      ]);
    });

  const connected = status === "connected";

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      <SimulatedBadge />
      <Text style={[styles.title, { color: colors.text }]}>Adapter check (temporary)</Text>
      <Text style={{ color: colors.muted }}>Status: {status}</Text>

      <ScenarioPicker />

      <View style={styles.buttons}>
        <Button
          label={connected ? "Disconnect" : "Connect"}
          disabled={busy || status === "connecting"}
          onPress={() => run(connected ? disconnect : connect)}
          color={colors.accent}
        />
        <Button label="Read all" disabled={busy || !connected} onPress={readAll} color={colors.accent} />
        <Button label="Starting check" disabled={busy || !connected} onPress={startingCheck} color={colors.accent} />
      </View>

      {message && (
        <Text accessibilityRole="alert" style={[styles.error, { color: colors.error }]}>
          {message}
        </Text>
      )}

      {rows.map((row) => (
        <View key={row.label} style={[styles.row, { borderColor: colors.border }]}>
          <Text style={[styles.rowLabel, { color: colors.muted }]}>{row.label}</Text>
          <Text style={[styles.rowValue, { color: colors.text }]}>{row.value}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

function Button(props: { label: string; onPress: () => void; disabled: boolean; color: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: props.disabled }}
      disabled={props.disabled}
      onPress={props.onPress}
      style={[styles.button, { backgroundColor: props.color, opacity: props.disabled ? 0.45 : 1 }]}
    >
      <Text style={styles.buttonText}>{props.label}</Text>
    </Pressable>
  );
}

const lightColors = {
  background: "#FFFFFF",
  text: "#111827",
  muted: "#4B5563",
  border: "#E5E7EB",
  accent: "#1D4ED8",
  error: "#B91C1C",
};
const darkColors = {
  background: "#0B0F17",
  text: "#F9FAFB",
  muted: "#D1D5DB",
  border: "#374151",
  accent: "#2563EB",
  error: "#FCA5A5",
};

const styles = StyleSheet.create({
  container: { padding: 16, gap: 16 },
  title: { fontSize: 22, fontWeight: "700" },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  button: { minHeight: 48, paddingHorizontal: 16, borderRadius: 10, justifyContent: "center" },
  buttonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  error: { fontSize: 14, fontWeight: "600" },
  row: { borderTopWidth: 1, paddingTop: 8, gap: 2 },
  rowLabel: { fontSize: 13 },
  rowValue: { fontSize: 16 },
});
