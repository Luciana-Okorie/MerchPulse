export type MonthPnl = {
  month: string;
  grossRevenue: number;
  discounts: number;
  refunds: number;
  netSales: number;
  cogs: number;
  grossProfit: number;
  shipping: number;
  transactionFees: number;
  advertising: number;
  operatingExpenses: number;
  netProfit: number;
  orders: number;
};

const months = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const revenue = [82600, 78400, 91900, 87400, 96300, 102800, 98500, 108400, 101200, 115600, 126300, 132800];
const discounts = [2148, 2038, 2389, 2272, 2504, 2673, 2561, 2818, 2631, 3006, 3284, 3453];
const refunds = [2478, 2352, 2757, 2622, 2889, 3084, 2955, 3252, 3036, 3468, 3789, 3984];
const advertising = [9200, 8800, 9800, 9400, 10200, 11100, 10500, 11800, 10900, 12600, 13900, 14500];
const operating = [14700, 14900, 15100, 15400, 15700, 16000, 16200, 16500, 16800, 17100, 17600, 18000];
const orders = [1084, 1021, 1196, 1143, 1252, 1337, 1281, 1410, 1316, 1505, 1644, 1728];

export const monthlyPnl: MonthPnl[] = months.map((month, index) => {
  const grossRevenue = revenue[index];
  const netSales = grossRevenue - discounts[index] - refunds[index];
  const cogs = Math.round(netSales * 0.39);
  const shipping = Math.round(netSales * 0.032);
  const transactionFees = Math.round(netSales * 0.029);
  const grossProfit = netSales - cogs;
  const netProfit = grossProfit - shipping - transactionFees - advertising[index] - operating[index];

  return {
    month,
    grossRevenue,
    discounts: discounts[index],
    refunds: refunds[index],
    netSales,
    cogs,
    grossProfit,
    shipping,
    transactionFees,
    advertising: advertising[index],
    operatingExpenses: operating[index],
    netProfit,
    orders: orders[index],
  };
});

export const products = [
  { sku: "CLD-01", name: "Cloud Knit Sweater", units: 1842, revenue: 110520, cogs: 38682, returns: 61, color: "#635bff" },
  { sku: "EVR-02", name: "Everyday Tote", units: 2156, revenue: 86240, cogs: 25872, returns: 42, color: "#29a879" },
  { sku: "STN-03", name: "Stoneware Set", units: 984, revenue: 78720, cogs: 27552, returns: 49, color: "#e5a84b" },
  { sku: "LMP-04", name: "Arc Table Lamp", units: 632, revenue: 75840, cogs: 34128, returns: 38, color: "#e77e67" },
  { sku: "LIN-05", name: "Linen Duvet Cover", units: 728, revenue: 65520, cogs: 22932, returns: 31, color: "#7d8fb3" },
];

export const totals = monthlyPnl.reduce(
  (acc, month) => ({
    grossRevenue: acc.grossRevenue + month.grossRevenue,
    netSales: acc.netSales + month.netSales,
    cogs: acc.cogs + month.cogs,
    grossProfit: acc.grossProfit + month.grossProfit,
    refunds: acc.refunds + month.refunds,
    advertising: acc.advertising + month.advertising,
    operatingExpenses: acc.operatingExpenses + month.operatingExpenses,
    netProfit: acc.netProfit + month.netProfit,
    orders: acc.orders + month.orders,
  }),
  {
    grossRevenue: 0, netSales: 0, cogs: 0, grossProfit: 0, refunds: 0,
    advertising: 0, operatingExpenses: 0, netProfit: 0, orders: 0,
  },
);

export function currency(value: number, compact = false) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
    notation: compact ? "compact" : "standard",
  }).format(value);
}

export function getMonthSummary(index: number) {
  const current = monthlyPnl[index];
  const previous = monthlyPnl[Math.max(index - 1, 0)];
  const change = (value: number, prior: number) => prior === 0 ? 0 : ((value - prior) / prior) * 100;
  return {
    ...current,
    grossMargin: current.netSales ? (current.grossProfit / current.netSales) * 100 : 0,
    netMargin: current.netSales ? (current.netProfit / current.netSales) * 100 : 0,
    revenueChange: change(current.grossRevenue, previous.grossRevenue),
    profitChange: change(current.netProfit, previous.netProfit),
    previous,
  };
}
