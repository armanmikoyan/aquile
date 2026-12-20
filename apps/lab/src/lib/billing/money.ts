export const MICROS_PER_USD = 1_000_000;

export function microsToUSD(micros: number) {
  return micros / MICROS_PER_USD;
}

function usdFormatter(digits: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

const dollars = usdFormatter(0);
const cents = usdFormatter(2);
const mills = usdFormatter(3);

export function amountLabel(value: number) {
  return dollars.format(value);
}

export function formatUSD(value: number) {
  return cents.format(value);
}

/** Show a third decimal only when rounding to cents would hide part of the rate. */
export function formatUSDRate(value: number) {
  const formatter = Math.round(value * 1000) % 10 === 0 ? cents : mills;

  return formatter.format(value);
}
