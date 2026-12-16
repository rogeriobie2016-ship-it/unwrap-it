import qrcode from 'qrcode-generator';

/** Dark squares of the code, row by row. Low redundancy when it is long: a screen has no scratches. */
export function qrModules(text: string): boolean[][] {
  const qr = qrcode(0, text.length < 120 ? 'M' : 'L');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => qr.isDark(y, x)));
}

/** Draws the code in a white square of this size, quiet border included. */
export function drawQr(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
  const m = qrModules(text);
  const n = m.length + 6;
  c.save();
  c.fillStyle = '#ffffff';
  c.fillRect(x, y, size, size);
  c.fillStyle = '#000000';
  // whole pixels, or the gray edges between the squares confuse the camera
  const at = (i: number) => Math.round(((i + 3) * size) / n);
  m.forEach((row, j) => row.forEach((dark, i) => dark && c.fillRect(x + at(i), y + at(j), at(i + 1) - at(i), at(j + 1) - at(j))));
  c.restore();
}
