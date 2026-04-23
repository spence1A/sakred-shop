/**
 * Returns a proxied URL for ferlyliving.com images to bypass hotlink protection.
 * All other URLs are returned as-is.
 */
export function proxyImageUrl(url: string): string {
  if (!url) return url;
  if (url.includes("ferlyliving.com")) {
    return `/api/img?url=${encodeURIComponent(url)}`;
  }
  return url;
}
