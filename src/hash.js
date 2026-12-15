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
      const separator = line.indexOf(":");
      if (separator === -1) continue;

      const suffix = line.slice(0, separator).trim().toUpperCase();
      const countText = line.slice(separator + 1).trim();
      const count = Number(countText);

      // Игнорируем повреждённые строки, чтобы не показывать ложные совпадения.
      if (!/^[A-F0-9]{35}$/.test(suffix)) continue;
      if (!/^\d+$/.test(countText) || !Number.isSafeInteger(count)) continue;

      result.push({ suffix, count });
    }
  }

  return result;
}
