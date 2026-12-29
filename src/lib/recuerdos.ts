// Sección «Compartir recuerdos»: lleva al álbum de fotos (/album) con un botón
// y con un código QR para escanear desde el móvil (p. ej. impreso en las mesas).

import QRCode from "qrcode";

/** Ruta de la página del álbum, dentro de la propia web. */
export const ALBUM_PATH = "/album";

/** URL absoluta del álbum en el dominio desde el que se sirve la página. */
export function albumUrl(origin: string | URL): string {
  return new URL(ALBUM_PATH, origin).href;
}

/**
 * QR en SVG. Se genera en el servidor, así que la página no carga JavaScript
 * extra y la URL no sale a ningún servicio de terceros. Fondo opaco: sobre una
 * foto de fondo, un QR transparente se lee mal.
 */
export function qrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    color: { dark: "#2b2420", light: "#fffdf9" },
  });
}
