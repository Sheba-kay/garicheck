import { StyleSheet, Text } from 'react-native';

import { scanCopy } from '@/content/scan';
import type { Verdict } from '@/scan/thresholds';
import { radius, space, useTheme } from '@/theme';

/** "Looks normal" (ok) or "Worth checking" (warning) pill. */
export function Indicator({ verdict }: { verdict: Verdict }) {
  const t = useTheme();
  const normal = verdict === 'normal';
  return (
    <Text
      style={[
        styles.pill,
        { color: normal ? t.ok : t.warning, backgroundColor: normal ? t.okBg : t.warningBg },
      ]}
    >
      {normal ? scanCopy.looksNormal : scanCopy.worthChecking}
    </Text>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: space.md,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
