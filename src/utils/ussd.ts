// A tel: link can't contain literal * or # -- they must be percent-encoded
// (encodeURIComponent leaves * alone, so it can't be used here).
export function ussdTelLink(code: string): string {
  const encoded = code.replace(/\*/g, '%2A').replace(/#/g, '%23')
  return `tel:${encoded}`
}
