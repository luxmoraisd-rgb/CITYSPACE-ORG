export const formatFixedPrice = (price) => {
  const amount = String(price ?? "").match(/[\d,]+/);
  if (!amount) return price;

  const numericAmount = Number(amount[0].replace(/,/g, ""));
  return Number.isFinite(numericAmount)
    ? `₹${numericAmount.toLocaleString("en-IN")}`
    : price;
};
