export function cleanCustomUrl(value) {
  let output = value.trim().toLowerCase();
  output = output.replace("https://", "").replace("http://", "");
  output = output.replace(/^www\./, "");
  output = output.split(" ").join("");

  while (output.endsWith("/")) {
    output = output.slice(0, -1);
  }

  return output.slice(0, 80);
}

export function slugFromInput(value) {
  const cleaned = cleanCustomUrl(value);
  const withoutDomain = cleaned
    .replace(/^link-my\.app\//, "")
    .replace(/^.*\/r\//, "")
    .replace(/^.*\//, "");

  return withoutDomain
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

export function normalizeUrl(value) {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return "";

  const hasWebProtocol = /^https?:\/\//i.test(trimmed);
  if (!hasWebProtocol && /^(?:https?:|[a-z][a-z\d+.-]*:\/\/)/i.test(trimmed)) return "";

  const valueWithProtocol = hasWebProtocol
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsedUrl = new URL(valueWithProtocol);
    if (!["http:", "https:"].includes(parsedUrl.protocol) || !parsedUrl.hostname) {
      return "";
    }
    return parsedUrl.toString();
  } catch {
    return "";
  }
}

export function parseLinkDestinations(form) {
  const iosInput = form.iosUrl.trim();
  const androidInput = form.androidUrl.trim();
  const websiteInput = form.fallbackUrl.trim();

  if (!iosInput && !androidInput) return { error: "link/store-required" };

  const iosUrl = normalizeUrl(iosInput);
  const androidUrl = normalizeUrl(androidInput);
  const websiteUrl = normalizeUrl(websiteInput);
  if ((iosInput && !iosUrl) || (androidInput && !androidUrl) || (websiteInput && !websiteUrl)) {
    return { error: "link/destinations-invalid" };
  }

  const fallbackUrl = websiteUrl || iosUrl || androidUrl;
  return {
    inputs: { iosUrl, androidUrl, fallbackUrl: websiteUrl },
    destinations: {
      iosUrl: iosUrl || fallbackUrl,
      androidUrl: androidUrl || fallbackUrl,
      fallbackUrl,
    },
  };
}

export function publicLinkForSlug(baseUrl, slug) {
  return `${baseUrl.replace(/\/$/, "")}/${slug}`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function buildWebsiteLinkHtml(url, anchorText, { style } = {}) {
  const parsedUrl = new URL(url);

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new Error("Website links must use HTTP or HTTPS.");
  }

  const styleAttribute = style ? ` style="${escapeHtml(style)}"` : "";
  return `<a href="${escapeHtml(parsedUrl.toString())}"${styleAttribute}>${escapeHtml(anchorText)}</a>`;
}

export function profileLinkForUser(baseUrl, uid) {
  return `${baseUrl.replace(/\/$/, "")}/perfil/${uid}`;
}

export function detectDestination(userAgent = navigator.userAgent) {
  const agent = userAgent.toLowerCase();

  if (/iphone|ipad|ipod/.test(agent)) {
    return "ios";
  }

  if (/android/.test(agent)) {
    return "android";
  }

  return "fallback";
}
