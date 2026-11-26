// Wording for the connect and scan flow (spec 0003). Change wording here only.

export const scanCopy = {
  notAvailable: 'not available on this car',
  connectButton: 'Connect and scan',
  rescanButton: 'Scan again',
  disconnectButton: 'Disconnect',
  reconnectButton: 'Reconnect',
  connecting: 'Connecting to the adapter…',
  scanning: 'Reading your car…',
  readyHint: 'Plug the adapter into the car, turn the key to ON, then connect.',
  connectFailed: 'Could not connect to the adapter. Check it is plugged in and the key is ON, then try again.',
  lostTitle: 'The adapter stopped answering',
  lostBody: 'The connection dropped. Check the adapter is still plugged in, then reconnect.',
  lostDuringScan: 'The scan did not finish, so no results are shown.',
  lostAfterScan: 'These results were read before the connection dropped.',
  scannedAt: (time: string) => `Scanned at ${time}`,
  sections: {
    codes: 'Fault codes',
    readiness: 'Readiness',
    coolant: 'Coolant temperature',
    battery: 'Battery voltage',
  },
} as const;
