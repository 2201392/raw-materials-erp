export function nextCode(prefix: string, codes: string[], pad = 4): string {
  const re = new RegExp(`^${prefix}-(\\d+)$`, 'i');
  const max = codes.reduce((acc, raw) => {
    const m = String(raw ?? '').trim().match(re);
    return m ? Math.max(acc, Number(m[1])) : acc;
  }, 0);
  return `${prefix}-${String(max + 1).padStart(pad, '0')}`;
}