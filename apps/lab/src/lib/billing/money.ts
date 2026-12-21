export const MICROS_PER_USD = 1_000_000;

export function microsToUSD(micros: number) {
  return micros / MICROS_PER_USD;
}

function usdFormatter(digits: number, maximumFractionDigits = digits) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits,
  });
}

const dollars = usdFormatter(0);
const cents = usdFormatter(2);
const micros = usdFormatter(2, 6);

export function amountLabel(value: number) {
  return dollars.format(value);
}

export function formatUSD(value: number) {
  return (Math.abs(value) < 0.01 ? micros : cents).format(value);
}

/** Preserve quoted precision down to the Engine's smallest unit. */
export function formatUSDRate(value: number) {
  return micros.format(value);
}
