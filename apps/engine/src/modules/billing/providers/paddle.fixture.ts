const line = (id: string, index: number, net: string, tax: string, gross: string) => ({
  id,
  price_id: `pri_${index}`,
  quantity: 1,
  totals: { subtotal: net, tax, total: gross, discount: "0" },
});

export const USER = "11111111-1111-4111-8111-111111111111";

export function transaction(taxMode = "external", inclusive = false) {
  const subtotal = inclusive ? "455" : "546";
  const total = inclusive ? "546" : "655";
  const items = ["500", "46"].map((amount, index) => ({
    quantity: 1,
    price: {
      id: `pri_${index}`,
      product_id: "pro_1",
      tax_mode: taxMode,
      quantity: { minimum: 1, maximum: 1 },
      unit_price: { currency_code: "USD", amount },
    },
  }));
  return {
    id: "txn_1",
    status: "completed",
    custom_data: { userId: USER, amountCents: 500, processingFeeCents: 46, feeVersion: 1 },
    currency_code: "USD",
    customer_id: "ctm_1",
    items,
    payments: [{ status: "captured", amount: total }],
    details: {
      tax_rates_used: [],
      line_items: inclusive
        ? [line("fee", 1, "38", "8", "46"), line("balance", 0, "417", "83", "500")]
        : [line("fee", 1, "46", "9", "55"), line("balance", 0, "500", "100", "600")],
      totals: {
        subtotal,
        total,
        grand_total: total,
        tax: inclusive ? "91" : "109",
        discount: "0",
        currency_code: "USD",
        credit: "0",
        credit_to_balance: "0",
        balance: "0",
      },
    },
  };
}
