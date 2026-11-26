// Feature 2: bundled fault code table and lookup. Pure data plus one pure
// function, no OBD traffic. Screens get plain language text and an urgency
// level for each code; they never interpret code strings themselves.

import type { Dtc } from './types';

/** stop = Stop now, soon = Check soon, watch = Keep an eye on it. */
export type Urgency = 'stop' | 'soon' | 'watch';

export const URGENCY_LABEL: Record<Urgency, string> = {
  stop: 'Stop now',
  soon: 'Check soon',
  watch: 'Keep an eye on it',
};

/** Where the explanation came from, so a screen can label it honestly. */
export type DtcSource = 'known' | 'unknown' | 'manufacturer';

export type DtcKind = 'stored' | 'pending';

export type DtcInfo = {
  code: string;
  kind: DtcKind;
  text: string;
  urgency: Urgency;
  source: DtcSource;
};

type Entry = { text: string; urgency: Urgency };

export const UNKNOWN_TEXT = 'This code is not in our list. See a mechanic to check it.';
export const MANUFACTURER_TEXT =
  'This code is specific to the make of your car. A mechanic who knows this make can read what it means.';

/** The most common generic engine and emissions codes. */
const TABLE: Record<string, Entry> = {
  // Air and fuel mixture
  P0100: { text: 'The sensor that measures air going into the engine has a problem. The engine may run poorly.', urgency: 'soon' },
  P0101: { text: 'The air flow sensor is giving readings that do not make sense. Often it is dirty or there is an air leak.', urgency: 'soon' },
  P0102: { text: 'The air flow sensor signal is too low. It may be unplugged, dirty, or faulty.', urgency: 'soon' },
  P0103: { text: 'The air flow sensor signal is too high. Check its wiring and plug.', urgency: 'soon' },
  P0106: { text: 'The engine pressure sensor (MAP) is giving odd readings. Often a vacuum hose is loose.', urgency: 'soon' },
  P0110: { text: 'The sensor that measures the temperature of incoming air has a problem.', urgency: 'watch' },
  P0113: { text: 'The incoming air temperature sensor reads too high. It may be unplugged.', urgency: 'watch' },
  P0115: { text: 'The engine temperature sensor has a problem, so the engine cannot tell how hot it is.', urgency: 'soon' },
  P0117: { text: 'The engine temperature sensor signal is too low. Check the sensor and its wiring.', urgency: 'soon' },
  P0118: { text: 'The engine temperature sensor signal is too high. Check the sensor and its wiring.', urgency: 'soon' },
  P0120: { text: 'The throttle position sensor has a problem. The car may hesitate or not respond well to the pedal.', urgency: 'soon' },
  P0121: { text: 'The throttle position sensor is giving readings that do not make sense. Acceleration may be poor.', urgency: 'soon' },
  P0122: { text: 'The throttle position sensor signal is too low.', urgency: 'soon' },
  P0123: { text: 'The throttle position sensor signal is too high.', urgency: 'soon' },
  P0125: { text: 'The engine takes too long to warm up. The thermostat may be stuck open.', urgency: 'watch' },
  P0128: { text: 'The engine is running cooler than it should. The thermostat is often stuck open.', urgency: 'watch' },
  P0130: { text: 'The front oxygen sensor (bank 1) has a problem. Fuel use may go up.', urgency: 'soon' },
  P0131: { text: 'The front oxygen sensor (bank 1) signal is too low.', urgency: 'soon' },
  P0133: { text: 'The front oxygen sensor (bank 1) is slow to respond. It is usually worn out. Fuel use may go up.', urgency: 'watch' },
  P0134: { text: 'The front oxygen sensor (bank 1) shows no activity. It may be dead or unplugged.', urgency: 'soon' },
  P0135: { text: 'The heater inside the front oxygen sensor (bank 1) is not working.', urgency: 'watch' },
  P0136: { text: 'The rear oxygen sensor (bank 1) has a problem.', urgency: 'watch' },
  P0141: { text: 'The heater inside the rear oxygen sensor (bank 1) is not working.', urgency: 'watch' },
  P0171: { text: 'The engine is getting too much air or too little fuel (bank 1). Often an air leak or a weak fuel pump.', urgency: 'soon' },
  P0172: { text: 'The engine is getting too much fuel (bank 1). Fuel use goes up and the engine may smoke.', urgency: 'soon' },
  P0174: { text: 'The engine is getting too much air or too little fuel (bank 2). Often an air leak or a weak fuel pump.', urgency: 'soon' },
  P0175: { text: 'The engine is getting too much fuel (bank 2). Fuel use goes up.', urgency: 'soon' },
  P0190: { text: 'The fuel pressure sensor has a problem.', urgency: 'soon' },
  P0201: { text: 'The fuel injector for cylinder 1 has an electrical problem.', urgency: 'soon' },
  P0202: { text: 'The fuel injector for cylinder 2 has an electrical problem.', urgency: 'soon' },
  P0203: { text: 'The fuel injector for cylinder 3 has an electrical problem.', urgency: 'soon' },
  P0204: { text: 'The fuel injector for cylinder 4 has an electrical problem.', urgency: 'soon' },
  P0217: { text: 'The engine is overheating. Stop the engine and let it cool before driving again.', urgency: 'stop' },
  P0230: { text: 'The fuel pump circuit has a problem. The car may stall or not start.', urgency: 'soon' },

  // Misfires: driving on a misfire can quickly destroy the catalytic converter
  P0300: { text: 'The engine is misfiring in more than one cylinder. Driving on it can damage the engine and exhaust.', urgency: 'stop' },
  P0301: { text: 'Cylinder 1 is misfiring. Often a spark plug, coil, or injector. Driving on it can damage the exhaust.', urgency: 'stop' },
  P0302: { text: 'Cylinder 2 is misfiring. Often a spark plug, coil, or injector. Driving on it can damage the exhaust.', urgency: 'stop' },
  P0303: { text: 'Cylinder 3 is misfiring. Often a spark plug, coil, or injector. Driving on it can damage the exhaust.', urgency: 'stop' },
  P0304: { text: 'Cylinder 4 is misfiring. Often a spark plug, coil, or injector. Driving on it can damage the exhaust.', urgency: 'stop' },
  P0305: { text: 'Cylinder 5 is misfiring. Often a spark plug, coil, or injector. Driving on it can damage the exhaust.', urgency: 'stop' },
  P0306: { text: 'Cylinder 6 is misfiring. Often a spark plug, coil, or injector. Driving on it can damage the exhaust.', urgency: 'stop' },

  // Ignition and engine timing
  P0325: { text: 'The knock sensor has a problem. The engine may lose some power.', urgency: 'soon' },
  P0335: { text: 'The crankshaft position sensor has a problem. The engine may cut out or not start.', urgency: 'soon' },
  P0336: { text: 'The crankshaft position sensor signal is unreliable. The engine may cut out.', urgency: 'soon' },
  P0340: { text: 'The camshaft position sensor has a problem. The car may be hard to start.', urgency: 'soon' },
  P0341: { text: 'The camshaft position sensor signal is unreliable. The car may be hard to start.', urgency: 'soon' },
  P0351: { text: 'The ignition coil for cylinder 1 has an electrical problem.', urgency: 'soon' },
  P0352: { text: 'The ignition coil for cylinder 2 has an electrical problem.', urgency: 'soon' },

  // Emissions controls
  P0400: { text: 'The exhaust gas recirculation (EGR) system has a problem.', urgency: 'watch' },
  P0401: { text: 'Not enough exhaust gas is being recirculated. The EGR passages are often blocked with carbon.', urgency: 'watch' },
  P0402: { text: 'Too much exhaust gas is being recirculated. The engine may idle roughly.', urgency: 'soon' },
  P0420: { text: 'The catalytic converter (bank 1) is not cleaning the exhaust well. It may be worn out.', urgency: 'watch' },
  P0430: { text: 'The catalytic converter (bank 2) is not cleaning the exhaust well. It may be worn out.', urgency: 'watch' },
  P0440: { text: 'The fuel vapour system has a problem. Check that the fuel cap is tight.', urgency: 'watch' },
  P0441: { text: 'The fuel vapour system is not purging correctly.', urgency: 'watch' },
  P0442: { text: 'There is a small leak in the fuel vapour system. Check that the fuel cap is tight.', urgency: 'watch' },
  P0446: { text: 'The fuel vapour system vent has a problem.', urgency: 'watch' },
  P0455: { text: 'There is a large leak in the fuel vapour system. The fuel cap is often loose or missing.', urgency: 'watch' },
  P0456: { text: 'There is a very small leak in the fuel vapour system. Check that the fuel cap is tight.', urgency: 'watch' },

  // Speed, idle, and engine computer
  P0500: { text: 'The vehicle speed sensor has a problem. The speedometer or gear changes may act up.', urgency: 'soon' },
  P0505: { text: 'The idle control system has a problem. The engine may idle too fast, too slow, or stall.', urgency: 'soon' },
  P0506: { text: 'The engine idles slower than it should. It may stall at a stop.', urgency: 'soon' },
  P0507: { text: 'The engine idles faster than it should. Often an air leak or a dirty throttle.', urgency: 'watch' },
  P0520: { text: 'The oil pressure sensor has a problem. Check the oil level before driving.', urgency: 'soon' },
  P0524: { text: 'Engine oil pressure is too low. Stop the engine and check the oil. Driving on it can ruin the engine.', urgency: 'stop' },
  P0562: { text: 'The car’s electrical voltage is too low. The battery or alternator may be failing.', urgency: 'soon' },
  P0563: { text: 'The car’s electrical voltage is too high. The charging system may be faulty.', urgency: 'soon' },
  P0600: { text: 'The engine computer lost contact with another part of the car.', urgency: 'soon' },
  P0605: { text: 'The engine computer has an internal memory fault.', urgency: 'soon' },

  // Transmission (reported by the engine computer)
  P0700: { text: 'The gearbox computer has found a fault. A gearbox mechanic can read the details.', urgency: 'soon' },
  P0715: { text: 'The gearbox input speed sensor has a problem. Gear changes may be rough.', urgency: 'soon' },
  P0740: { text: 'The gearbox torque converter clutch has a problem. Fuel use may go up.', urgency: 'soon' },

  // Electronic throttle
  P2101: { text: 'The electronic throttle motor has a problem. The car may lose power.', urgency: 'soon' },
  P2135: { text: 'The two throttle position signals disagree. The car may suddenly lose power. Drive carefully to a mechanic.', urgency: 'stop' },
};

/**
 * Plain language text and urgency for one code.
 * Order matters: manufacturer codes are never guessed from the generic table,
 * and a pending code (not confirmed yet) is always Keep an eye on it.
 */
export function describeDtc(dtc: Dtc, kind: DtcKind): DtcInfo {
  let text: string;
  let urgency: Urgency;
  let source: DtcSource;

  const entry = dtc.manufacturerSpecific ? undefined : TABLE[dtc.code];
  if (dtc.manufacturerSpecific) {
    text = MANUFACTURER_TEXT;
    urgency = 'soon';
    source = 'manufacturer';
  } else if (entry) {
    text = entry.text;
    urgency = entry.urgency;
    source = 'known';
  } else {
    text = UNKNOWN_TEXT;
    urgency = 'soon';
    source = 'unknown';
  }

  if (kind === 'pending') urgency = 'watch';
  return { code: dtc.code, kind, text, urgency, source };
}
