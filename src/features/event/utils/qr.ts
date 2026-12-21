import QRCode from "qrcode";

/** Un QR como un solo trazo SVG (módulos negros sobre blanco), sin HTML intermedio. */
export function qrPath(text: string): { size: number; path: string } {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  const data = qr.modules.data;
  let path = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[y * size + x]) path += `M${x} ${y}h1v1h-1z`;
    }
  }
  return { size, path };
}

/** El QR de `text` como un SVG completo (blanco con margen de 2 módulos, módulos negros), listo para pintar. */
export function qrSvg(text: string): string {
  const { size, path } = qrPath(text);
  const quiet = 2;
  const box = size + quiet * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-quiet} ${-quiet} ${box} ${box}" shape-rendering="crispEdges" width="100%" height="100%"><rect x="${-quiet}" y="${-quiet}" width="${box}" height="${box}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}
