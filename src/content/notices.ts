// All safety and placeholder wording, exactly as spec 0002's Copy table (AC-5).
// Change wording here only.

export const copy = {
  appName: 'garicheck',
  tagline: 'See what your car is reporting, in plain words.',
  parked: {
    title: 'Park before you scan',
    body: 'Park in a safe place with the handbrake on before you scan. Never use the app while driving.',
  },
  coverage: "garicheck reads engine and emissions faults only. It can't see airbags, ABS, gearbox, or other systems.",
  readOnly: 'garicheck only reads your car. It never clears codes or changes anything.',
  notDiagnosis:
    'This is information, not a diagnosis. A fault code points to a system, not to one failed part. For anything marked Stop now or Check soon, see a mechanic.',
  scanButton: 'Scan my car',
  scanParkedReminder: 'Parked with the handbrake on?',
  historyPlaceholder: 'Scan history is coming in a later release. Your past scans will be saved here, on this phone.',
  remindersPlaceholder: 'Maintenance reminders are coming in a later release.',
  tabs: { home: 'Home', history: 'History', reminders: 'Reminders' },
} as const;
