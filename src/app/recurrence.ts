// Exact level counts for T(n) = aT(n/b) + n^k, n = b^height, T(1) = 1.
export function recurrenceLevels(a: number, b: number, k: number, height: number) {
  return Array.from({ length: height + 1 }, (_, level) => {
    const nodes = a ** level;
    const size = b ** (height - level);
    const perNode = level === height ? 1 : size ** k;
    return { level, nodes, size, perNode, total: nodes * perNode };
  });
}

// Return TeX and keep nonintegral exponents symbolic. Rounding changes the Θ class.
export function leafPower(a: number, b: number): string {
  const power = Math.round(Math.log(a) / Math.log(b));
  if (b ** power !== a) return `n^{\\log_{${b}} ${a}}`;
  return power === 0 ? '1' : power === 1 ? 'n' : `n^${power}`;
}
