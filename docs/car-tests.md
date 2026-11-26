# Car test log

Every car tried with a real adapter (feature 9, [spec 0007](specs/0007-real-bluetooth-adapter.md)). Add one row per car, even when it does not answer. A car that fails is useful data for the report.

**Adapter used**: _model, and Classic Bluetooth or BLE_
**Phone**: _model, Android version_
**App build**: _commit, from `git log --oneline -1`_

| Date | Make | Model | Year | Fuel | Answered? | Protocol (`ATDPN`) | Codes read | Voltage read | Notes |
|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | | |

**How to fill it**
- **Answered?**: Yes, No, or Partly (some readings worked).
- **Protocol**: the car's OBD protocol, for example `A6` (CAN) or `A3` (an older protocol), if you can see it.
- **Codes read** and **Voltage read**: Yes or No.
- **Notes**: anything odd, like slow replies, a dropped link, or a reading that looked wrong.
