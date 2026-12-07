/** Resolve bundled artwork at the point of use while keeping fixture values portable. */
export function publicAssetUrl(url: string): string {
  return url.startsWith('/art/') ? `${import.meta.env?.BASE_URL ?? '/'}${url.slice(1)}` : url
}
