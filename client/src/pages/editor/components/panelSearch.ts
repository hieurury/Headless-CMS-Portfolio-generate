// Match Vietnamese labels even when accents are omitted, as well as raw prop and registry keys.
function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
}

export function panelSearch(input: string) {
  const tokens = normalize(input.trim()).split(/\s+/);
  return (...labels: (string | undefined)[]) => {
    const text = normalize(labels.join(' '));
    return tokens.every((token) => text.includes(token));
  };
}
