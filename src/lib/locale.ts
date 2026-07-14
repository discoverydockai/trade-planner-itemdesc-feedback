import { countries } from "./countries";

/**
 * Best-effort browser → ISO-2 country code inference for the user's physical
 * location. Used to pre-fill the "From" field so a shipper based in the
 * Netherlands sees "Netherlands" rather than the United States default.
 *
 * Order of precedence:
 *   1. IANA time zone (most accurate signal for physical location).
 *      `navigator.language` can easily be "en-US" or "en-GB" for someone in
 *      the Netherlands, so we prefer the time zone.
 *   2. Locale region (`Intl.Locale#region`), as a fallback.
 *   3. The language-tag dash suffix (e.g. "en-NL" → "NL"), as a final fallback.
 */

// Curated map of common IANA time zones → ISO-3166-1 alpha-2 codes. This is
// a deliberate minimal list rather than a dependency; it covers the majority
// of users and any miss falls through to the language-based fallback.
const TZ_TO_COUNTRY: Record<string, string> = {
  // North America
  "America/New_York": "US",
  "America/Chicago": "US",
  "America/Denver": "US",
  "America/Los_Angeles": "US",
  "America/Phoenix": "US",
  "America/Anchorage": "US",
  "America/Detroit": "US",
  "America/Boise": "US",
  "America/Indianapolis": "US",
  "Pacific/Honolulu": "US",
  "America/Toronto": "CA",
  "America/Vancouver": "CA",
  "America/Edmonton": "CA",
  "America/Winnipeg": "CA",
  "America/Halifax": "CA",
  "America/St_Johns": "CA",
  "America/Mexico_City": "MX",
  "America/Tijuana": "MX",
  "America/Monterrey": "MX",
  // South America
  "America/Sao_Paulo": "BR",
  "America/Buenos_Aires": "AR",
  "America/Argentina/Buenos_Aires": "AR",
  "America/Santiago": "CL",
  "America/Lima": "PE",
  "America/Bogota": "CO",
  "America/Caracas": "VE",
  "America/Montevideo": "UY",
  // Europe
  "Europe/London": "GB",
  "Europe/Dublin": "IE",
  "Europe/Paris": "FR",
  "Europe/Berlin": "DE",
  "Europe/Amsterdam": "NL",
  "Europe/Brussels": "BE",
  "Europe/Luxembourg": "LU",
  "Europe/Madrid": "ES",
  "Europe/Lisbon": "PT",
  "Europe/Rome": "IT",
  "Europe/Vienna": "AT",
  "Europe/Zurich": "CH",
  "Europe/Stockholm": "SE",
  "Europe/Oslo": "NO",
  "Europe/Copenhagen": "DK",
  "Europe/Helsinki": "FI",
  "Europe/Reykjavik": "IS",
  "Europe/Warsaw": "PL",
  "Europe/Prague": "CZ",
  "Europe/Bratislava": "SK",
  "Europe/Budapest": "HU",
  "Europe/Athens": "GR",
  "Europe/Bucharest": "RO",
  "Europe/Sofia": "BG",
  "Europe/Belgrade": "RS",
  "Europe/Zagreb": "HR",
  "Europe/Ljubljana": "SI",
  "Europe/Riga": "LV",
  "Europe/Tallinn": "EE",
  "Europe/Vilnius": "LT",
  "Europe/Istanbul": "TR",
  "Europe/Moscow": "RU",
  "Europe/Kiev": "UA",
  "Europe/Kyiv": "UA",
  // Asia
  "Asia/Tokyo": "JP",
  "Asia/Seoul": "KR",
  "Asia/Shanghai": "CN",
  "Asia/Hong_Kong": "HK",
  "Asia/Singapore": "SG",
  "Asia/Taipei": "TW",
  "Asia/Bangkok": "TH",
  "Asia/Jakarta": "ID",
  "Asia/Manila": "PH",
  "Asia/Kuala_Lumpur": "MY",
  "Asia/Ho_Chi_Minh": "VN",
  "Asia/Kolkata": "IN",
  "Asia/Calcutta": "IN",
  "Asia/Karachi": "PK",
  "Asia/Dhaka": "BD",
  "Asia/Dubai": "AE",
  "Asia/Riyadh": "SA",
  "Asia/Qatar": "QA",
  "Asia/Tel_Aviv": "IL",
  "Asia/Jerusalem": "IL",
  // Australia & Oceania
  "Australia/Sydney": "AU",
  "Australia/Melbourne": "AU",
  "Australia/Brisbane": "AU",
  "Australia/Perth": "AU",
  "Australia/Adelaide": "AU",
  "Pacific/Auckland": "NZ",
  // Africa
  "Africa/Cairo": "EG",
  "Africa/Johannesburg": "ZA",
  "Africa/Lagos": "NG",
  "Africa/Nairobi": "KE",
  "Africa/Casablanca": "MA",
  "Africa/Algiers": "DZ",
  "Africa/Accra": "GH",
};

export function inferOriginCountryCode(): string | undefined {
  // 1. Time zone — best signal for physical location.
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TZ_TO_COUNTRY[tz]) return TZ_TO_COUNTRY[tz];
  } catch {
    // Intl unavailable — fall through.
  }

  // 2. Language tag region (e.g. "en-US" → "US", "nl" → no region).
  try {
    const raw =
      typeof navigator !== "undefined"
        ? navigator.language || navigator.languages?.[0]
        : undefined;
    if (raw) {
      try {
        const loc = new Intl.Locale(raw);
        if (loc.region) return loc.region;
      } catch {
        // Older browsers — fall through to manual split.
      }
      if (raw.includes("-")) {
        const suffix = raw.split("-")[1]?.toUpperCase();
        if (suffix) return suffix;
      }
    }
  } catch {
    // navigator unavailable.
  }

  return undefined;
}

/** Returns the country name (matching the playground's `countries` list) for
 *  the user's most-likely physical location, or undefined when nothing matches. */
export function inferOriginCountryName(): string | undefined {
  const code = inferOriginCountryCode();
  if (!code) return undefined;
  return countries.find((c) => c.code === code)?.name;
}
