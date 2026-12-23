import Anthropic from "@anthropic-ai/sdk";
import { currency, getMonthSummary, monthlyPnl, products } from "@/lib/finance";

export async function GET() {
  return Response.json({ mode: process.env.ANTHROPIC_API_KEY ? "claude" : "offline" });
}

function offlineAnswer(question: string, monthIndex: number) {
  const month = getMonthSummary(monthIndex);
  const previous = month.previous;
  const normalized = question.toLowerCase();
  const source = `${month.month} 2026`;

  if (normalized.includes("product") || normalized.includes("sku") || normalized.includes("margin")) {
    const ranked = [...products].map((product) => ({
      ...product,
      margin: ((product.revenue - product.cogs) / product.revenue) * 100,
      profit: product.revenue - product.cogs,
    }));
    const rankByProfit = normalized.includes("profit") || normalized.includes("highest");
    ranked.sort((a, b) => rankByProfit ? b.profit - a.profit : b.margin - a.margin);
    const best = ranked[0];
    const lowest = ranked[ranked.length - 1];
    const ranking = rankByProfit
      ? `${best.name} (${best.sku}) leads by gross profit dollars at ${currency(best.profit)} (${best.margin.toFixed(1)}% margin); ${lowest.name} is lowest at ${currency(lowest.profit)}.`
      : `${best.name} (${best.sku}) leads by gross margin at ${best.margin.toFixed(1)}% (${currency(best.profit)} gross profit); ${lowest.name} is lowest at ${lowest.margin.toFixed(1)}%.`;
    return `${ranking} These are year-to-date demo product figures. [Source: Product profitability data]`;
  }

  if (normalized.includes("advert") || normalized.includes("ad spend") || normalized.includes("marketing")) {
    const share = (month.advertising / month.netSales) * 100;
    return `Advertising spend was ${currency(month.advertising)} in ${source}, equal to ${share.toFixed(1)}% of net sales (${currency(month.netSales)}). The dashboard does not include channel-level attribution, so I can’t determine ad-driven profitability from this data alone. [Source: ${source} monthly P&L]`;
  }

  if (normalized.includes("decrease") || normalized.includes("change") || normalized.includes("why") || normalized.includes("compare")) {
    if (monthIndex === 0) {
      return `January net profit was ${currency(month.netProfit)} (${month.netMargin.toFixed(1)}% of net sales). The demo data starts in January, so there is no earlier month to compare and explain a change. [Source: ${source} monthly P&L]`;
    }
    const delta = month.netProfit - previous.netProfit;
    const direction = delta >= 0 ? "increased" : "decreased";
    const impacts = [
      { name: "Gross revenue", amount: month.grossRevenue - previous.grossRevenue },
      { name: "Discounts", amount: previous.discounts - month.discounts },
      { name: "Refunds", amount: previous.refunds - month.refunds },
      { name: "Cost of goods", amount: previous.cogs - month.cogs },
      { name: "Shipping", amount: previous.shipping - month.shipping },
      { name: "Transaction fees", amount: previous.transactionFees - month.transactionFees },
      { name: "Advertising", amount: previous.advertising - month.advertising },
      { name: "Operating expenses", amount: previous.operatingExpenses - month.operatingExpenses },
    ].sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount)).slice(0, 3);
    const drivers = impacts.map(({ name, amount }) =>
      `${name} ${amount >= 0 ? "added" : "reduced"} ${currency(Math.abs(amount))} to profit`,
    ).join("; ");
    return `Net profit ${direction} by ${currency(Math.abs(delta))} (${month.profitChange >= 0 ? "+" : ""}${month.profitChange.toFixed(1)}%) from ${previous.month} to ${month.month}. The largest line-item impacts were: ${drivers}. [Source: ${previous.month} and ${source} monthly P&L]`;
  }

  if (normalized.includes("cost") || normalized.includes("expense") || normalized.includes("reduce")) {
    return `In ${source}, operating expenses were ${currency(month.operatingExpenses)}, advertising was ${currency(month.advertising)}, and shipping plus transaction fees were ${currency(month.shipping + month.transactionFees)}. The sample doesn’t include vendor-level expense detail, so it can’t identify specific vendors to cut. [Source: ${source} monthly P&L]`;
  }

  return `For ${source}, gross revenue was ${currency(month.grossRevenue)}, net sales were ${currency(month.netSales)}, and net profit was ${currency(month.netProfit)} (${month.netMargin.toFixed(1)}% net margin). Net profit was ${month.profitChange >= 0 ? "up" : "down"} ${Math.abs(month.profitChange).toFixed(1)}% from the previous month. [Source: ${source} monthly P&L]`;
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return Response.json({ error: "Request body must be an object." }, { status: 400 });
  }

  const { question, monthIndex } = payload as { question?: unknown; monthIndex?: unknown };
  if (typeof question !== "string" || question.trim().length === 0 || question.length > 500) {
    return Response.json({ error: "Question must contain 1–500 characters." }, { status: 400 });
  }
  if (!Number.isInteger(monthIndex) || Number(monthIndex) < 0 || Number(monthIndex) >= monthlyPnl.length) {
    return Response.json({ error: "Month selection is invalid." }, { status: 400 });
  }

  const month = getMonthSummary(Number(monthIndex));
  const evidence = {
    selectedMonth: month.month,
    currentPnl: {
      grossRevenue: month.grossRevenue,
      discounts: month.discounts,
      refunds: month.refunds,
      netSales: month.netSales,
      cogs: month.cogs,
      grossProfit: month.grossProfit,
      shipping: month.shipping,
      transactionFees: month.transactionFees,
      advertising: month.advertising,
      operatingExpenses: month.operatingExpenses,
      netProfit: month.netProfit,
      grossMarginPercent: Number(month.grossMargin.toFixed(1)),
      netMarginPercent: Number(month.netMargin.toFixed(1)),
      orderCount: month.orders,
    },
    previousMonth: {
      name: month.previous.month,
      grossRevenue: month.previous.grossRevenue,
      netProfit: month.previous.netProfit,
    },
    products: products.map((product) => ({
      sku: product.sku,
      name: product.name,
      revenue: product.revenue,
      productCost: product.cogs,
      unitsSold: product.units,
      returnRatePercent: Number(((product.returns / product.units) * 100).toFixed(1)),
      grossMarginPercent: Number((((product.revenue - product.cogs) / product.revenue) * 100).toFixed(1)),
    })),
  };

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return Response.json({ answer: offlineAnswer(question, Number(monthIndex)), mode: "offline" });
  }

  try {
    const client = new Anthropic({ apiKey });
    const response = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5",
      max_tokens: 500,
      system: [
        "You are MerchPulse, an e-commerce financial assistant.",
        "Answer using only the supplied JSON financial evidence. Never invent or estimate figures, causes, products, or records.",
        "You may perform simple arithmetic from supplied values, but clearly describe derived values.",
        "If the evidence cannot answer a question, say what data is missing. Do not treat correlation as causation.",
        "Keep responses concise and include a final [Source: ...] reference to the supplied month P&L or product data.",
      ].join(" "),
      messages: [{
        role: "user",
        content: `Financial evidence (USD): ${JSON.stringify(evidence)}\n\nQuestion: ${question.trim()}`,
      }],
    });
    const answer = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n");
    if (!answer) {
      return Response.json({ error: "The AI assistant returned an empty response." }, { status: 502 });
    }
    return Response.json({ answer, mode: "claude" });
  } catch (error) {
    console.error("MerchPulse assistant request failed:", error);
    return Response.json({ error: "The AI assistant could not complete this request. Please try again." }, { status: 502 });
  }
}
