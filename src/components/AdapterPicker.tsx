import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { scanCopy } from '@/content/scan';
import { looksLikeObd, useObd, type PairedDevice } from '@/obd';
import { radius, space, useTheme } from '@/theme';

const c = scanCopy.adapter;

/**
 * Simulated or Bluetooth, and which paired adapter (spec 0007). Renders nothing
 * unless this build has Bluetooth, so Expo Go and the emulator are unchanged.
 */
export function AdapterPicker() {
  const t = useTheme();
  const { bluetoothSupported, kind, setKind, deviceAddress, setDevice, listPairedDevices, openBluetoothSettings } =
    useObd();
  const [devices, setDevices] = useState<PairedDevice[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setProblem(null);
    try {
      const list = await listPairedDevices();
      setDevices(list);
      if (!deviceAddress) {
        const guess = list.find((d) => looksLikeObd(d.name));
        if (guess) setDevice(guess.address);
      }
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      setProblem(code === 'PERMISSION' ? c.noPermission : code === 'DISABLED' ? c.bluetoothOff : c.listFailed);
      setDevices([]);
    }
  }, [deviceAddress, listPairedDevices, setDevice]);

  const chooseBluetooth = () => {
    setKind('bluetooth');
    if (devices === null) void refresh();
  };

  if (!bluetoothSupported) return null;

  return (
    <View style={styles.group}>
      <Text style={[styles.heading, { color: t.text }]}>{c.heading}</Text>
      <View accessibilityRole="radiogroup" style={styles.row}>
        <Option label={c.simulated} selected={kind === 'simulated'} onPress={() => setKind('simulated')} />
        <Option label={c.bluetooth} selected={kind === 'bluetooth'} onPress={chooseBluetooth} />
      </View>

      {kind === 'bluetooth' && (
        <>
          <Text style={[styles.hint, { color: t.muted }]}>{c.pairHint}</Text>
          {problem && <Text style={[styles.hint, { color: t.danger }]}>{problem}</Text>}
          {devices !== null && devices.length === 0 && !problem && (
            <Text style={[styles.hint, { color: t.text }]}>{c.noneFound}</Text>
          )}
          {devices?.map((d) => (
            <Option
              key={d.address}
              label={d.name}
              hint={d.address}
              selected={d.address === deviceAddress}
              onPress={() => setDevice(d.address)}
            />
          ))}
          <View style={styles.row}>
            <Link label={c.refresh} onPress={refresh} />
            <Link label={c.openSettings} onPress={openBluetoothSettings} />
          </View>
        </>
      )}
    </View>
  );
}

type OptionProps = { label: string; hint?: string; selected: boolean; onPress: () => void };

function Option({ label, hint, selected, onPress }: OptionProps) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      style={[
        styles.option,
        { backgroundColor: t.surface, borderColor: selected ? t.accentText : t.border },
      ]}
    >
      <View style={[styles.dot, { borderColor: selected ? t.accentText : t.muted }]}>
        {selected && <View style={[styles.dotFill, { backgroundColor: t.accentText }]} />}
      </View>
      <View style={styles.optionText}>
        <Text style={[styles.label, { color: t.text }]}>{label}</Text>
        {hint && <Text style={[styles.hint, { color: t.muted }]}>{hint}</Text>}
      </View>
    </Pressable>
  );
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.link, { borderColor: t.accentText, opacity: pressed ? 0.7 : 1 }]}
    >
      <Text style={[styles.linkLabel, { color: t.accentText }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  heading: { fontSize: 16, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  hint: { fontSize: 13, lineHeight: 18 },
  option: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 48,
    padding: space.md,
    borderWidth: 1.5,
    borderRadius: radius.card,
  },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dotFill: { width: 10, height: 10, borderRadius: 5 },
  optionText: { flex: 1, gap: 2 },
  label: { fontSize: 15, fontWeight: '600' },
  link: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderWidth: 1.5,
    borderRadius: radius.card,
  },
  linkLabel: { fontSize: 15, fontWeight: '600' },
});
