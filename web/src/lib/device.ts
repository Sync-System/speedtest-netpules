export function detectDevice(): string {
  const ua = navigator.userAgent;

  let os = "Unknown OS";
  if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
  else if (/Android/.test(ua)) os = "Android";
  // iPadOS Safari sends a desktop Mac user agent; no Mac has a touchscreen.
  else if (/Mac OS X/.test(ua)) os = navigator.maxTouchPoints > 1 ? "iPadOS" : "macOS";
  else if (/Windows/.test(ua)) os = "Windows";
  else if (/CrOS/.test(ua)) os = "ChromeOS";
  else if (/Linux/.test(ua)) os = "Linux";

  let browser = "Unknown browser";
  if (/Edg(A|iOS)?\//.test(ua)) browser = "Edge";
  else if (/OPR\//.test(ua)) browser = "Opera";
  else if (/SamsungBrowser\//.test(ua)) browser = "Samsung Internet";
  else if (/(Chrome|CriOS)\//.test(ua)) browser = "Chrome";
  else if (/(Firefox|FxiOS)\//.test(ua)) browser = "Firefox";
  else if (/Safari\//.test(ua)) browser = "Safari";

  return `${browser} on ${os}`;
}
