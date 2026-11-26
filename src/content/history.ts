// Wording for scan history (spec 0005). Change wording here only.

export const historyCopy = {
  title: 'Scan history',
  intro: 'Every finished scan is saved here, on this phone only.',
  empty: 'No scans saved yet. Finished scans appear here, and you can open them later with no adapter and no internet.',
  simulated: 'Simulated',
  lightOn: 'Check engine light on',
  lightOff: 'Check engine light off',
  lightUnknown: 'Check engine light not available',
  codes: (n: number) => (n === 0 ? 'No fault codes' : n === 1 ? '1 fault code' : `${n} fault codes`),
  savedBannerTitle: 'Saved scan, not live',
  savedBanner: (when: string) => `This scan was saved on ${when}. It shows what the car reported then, not now.`,
  simulatedNote: (car: string | null) =>
    `This scan came from the simulated adapter${car ? ` (${car})` : ''}, not a real car.`,
  atScanTime: 'At scan time',
  coolant: 'Coolant',
  voltage: 'Battery voltage',
  delete: 'Delete this scan',
  deleteConfirmTitle: 'Delete this scan?',
  deleteConfirmBody: 'It will be removed from this phone. This cannot be undone.',
  cancel: 'Cancel',
  notFound: 'This scan is no longer saved on this phone.',
} as const;

export const formatWhen = (date: Date) =>
  date.toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
