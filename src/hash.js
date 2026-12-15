// SHA-1 считается в браузере. crypto.subtle работает только на https или localhost.
export async function sha1Hex(text) {
  // Web Crypto принимает байты, поэтому сначала кодируем текст в UTF-8.
  const encoder = new TextEncoder();
  const data = encoder.encode(text);

  // SHA-1 здесь нужен только для поиска в базе утечек, а не для хранения паролей.
  const buf = await crypto.subtle.digest("SHA-1", data);
  const bytes = new Uint8Array(buf);

  // Каждый байт представляем двумя hex-символами, чтобы сравнить с ответом API.
  let result = "";
  for (let i = 0; i < bytes.length; i++) {
    let hex = bytes[i].toString(16);
    hex = hex.padStart(2, "0");
    result = result + hex;
  }

  return result.toUpperCase();
}

export const API = "https://api.pwnedpasswords.com/range/";
export const PREFIX_LEN = 5;

// Превращает строки ответа API "ОСТАТОК:ЧИСЛО" в массив объектов.
export function parseRange(text) {
  const lines = text.split("\n");
  const result = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Пустые строки пропускаем
    if (line !== "") {
      const parts = line.split(":");
      const suffix = parts[0];

      // Если число не удалось прочитать, считаем его нулём
      let count = parseInt(parts[1], 10);
      if (isNaN(count)) {
        count = 0;
      }

      result.push({ suffix: suffix, count: count });
    }
  }

  return result;
}
