import assert from "node:assert/strict";
import test from "node:test";
import { getMonthSummary, monthlyPnl, products } from "./finance";

test("monthly P&L reconciles from source categories without double counting", () => {
  for (const month of monthlyPnl) {
    assert.equal(month.netSales, month.grossRevenue - month.discounts - month.refunds);
    assert.equal(month.grossProfit, month.netSales - month.cogs);
    assert.equal(
      month.netProfit,
      month.grossProfit - month.shipping - month.transactionFees - month.advertising - month.operatingExpenses,
    );
  }
});

test("month comparison uses the preceding month and keeps the first month at zero change", () => {
  assert.equal(getMonthSummary(0).revenueChange, 0);
  const may = getMonthSummary(4);
  assert.equal(may.previous.month, "Apr");
  assert.equal(may.grossMargin, (may.grossProfit / may.netSales) * 100);
});

test("product profitability data has valid, bounded return rates", () => {
  for (const product of products) {
    assert.ok(product.units > 0);
    assert.ok(product.returns >= 0 && product.returns <= product.units);
    assert.ok(product.cogs >= 0 && product.cogs < product.revenue);
  }
});
