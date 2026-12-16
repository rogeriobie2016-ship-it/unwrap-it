// Dev only (?xr on the dev server): a simulated Quest 3, so the headset code runs in a normal browser.
// main.ts imports this only under import.meta.env.DEV, so it never reaches the published build.
import { metaQuest3, XRDevice } from 'iwer';

export function installEmulator() {
  const device = new XRDevice(metaQuest3);
  device.installRuntime({ forceInstall: true });
  Object.assign(window, { xrDevice: device });
}
