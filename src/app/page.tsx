"use client";

import {
  ArrowDownRight, ArrowUpRight, BarChart3, Bell, Boxes, ChevronDown,
  ChevronRight, CircleHelp, Download, FileSpreadsheet, FileText, Home, LayoutDashboard,
  Link2, Menu, Moon, MoreHorizontal, Package, Settings, Sparkles,
  Sun, Wallet, X, Zap,
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import { useEffect, useMemo, useState } from "react";
import { currency, getMonthSummary, monthlyPnl, products } from "@/lib/finance";
import { previewFinancialCsv } from "@/lib/csv";

type View = "Overview" | "Profit & Loss" | "Products" | "Forecast" | "Integrations" | "Settings";
type Scenario = "Conservative" | "Base" | "Upside";
type Message = { role: "assistant" | "user"; text: string };

const navigation: { name: View; icon: typeof Home }[] = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Profit & Loss", icon: FileText },
  { name: "Products", icon: Package },
  { name: "Forecast", icon: BarChart3 },
];

const formatPercent = (amount: number) => `${amount >= 0 ? "+" : ""}${amount.toFixed(1)}%`;

export default function HomePage() {
  const [view, setView] = useState<View>("Overview");
  const [selectedMonth, setSelectedMonth] = useState(11);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantMode, setAssistantMode] = useState<"checking" | "offline" | "claude">("checking");
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [connected, setConnected] = useState<string[]>([]);
  const [scenario, setScenario] = useState<Scenario>("Base");
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "Hi Alex! I’ve reviewed your latest numbers. Ask me about profitability, products, or what changed this month." },
  ]);
  const [question, setQuestion] = useState("");
  const [answering, setAnswering] = useState(false);
  const [csvStatus, setCsvStatus] = useState("");
  const month = getMonthSummary(selectedMonth);

  useEffect(() => {
    if (!assistantOpen) return;
    fetch("/api/assistant")
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to check assistant mode.");
        const result: { mode: "offline" | "claude" } = await response.json();
        setAssistantMode(result.mode);
      })
      .catch(() => setAssistantMode("offline"));
  }, [assistantOpen]);

  const forecast = useMemo(() => {
    const tail = monthlyPnl.slice(-3);
    const avgRevenue = tail.reduce((sum, item) => sum + item.grossRevenue, 0) / tail.length;
    const netSalesRatio = tail.reduce((sum, item) => sum + item.netSales, 0) / tail.reduce((sum, item) => sum + item.grossRevenue, 0);
    const avgExpenses = tail.reduce((sum, item) => sum + item.cogs + item.shipping + item.transactionFees + item.advertising + item.operatingExpenses, 0) / tail.length;
    const assumptions: Record<Scenario, { revenueGrowth: number; expenseGrowth: number }> = {
      Conservative: { revenueGrowth: 0.015, expenseGrowth: 0.03 },
      Base: { revenueGrowth: 0.035, expenseGrowth: 0.025 },
      Upside: { revenueGrowth: 0.05, expenseGrowth: 0.02 },
    };
    const { revenueGrowth, expenseGrowth } = assumptions[scenario];
    return [1, 2, 3].map((step) => ({
      month: ["Jan '27", "Feb '27", "Mar '27"][step - 1],
      revenue: Math.round(avgRevenue * (1 + revenueGrowth) ** step),
      expenses: Math.round(avgExpenses * (1 + expenseGrowth) ** step),
      profit: Math.round(avgRevenue * (1 + revenueGrowth) ** step * netSalesRatio - avgExpenses * (1 + expenseGrowth) ** step),
    }));
  }, [scenario]);

  const chartData = monthlyPnl.map((item, index) => ({
    ...item,
    selected: index === selectedMonth,
  }));
  const expenseData = [
    { name: "Cost of goods", value: month.cogs, color: "#635bff" },
    { name: "Operating", value: month.operatingExpenses, color: "#8d86ff" },
    { name: "Advertising", value: month.advertising, color: "#b4afff" },
    { name: "Shipping & fees", value: month.shipping + month.transactionFees, color: "#dddafe" },
  ];

  function downloadCsv() {
    const header = ["Month", "Gross revenue", "Discounts", "Refunds", "Net sales", "COGS", "Gross profit", "Shipping", "Transaction fees", "Advertising", "Operating expenses", "Net profit"];
    const rows = monthlyPnl.map((item) => [
      item.month, item.grossRevenue, item.discounts, item.refunds, item.netSales, item.cogs,
      item.grossProfit, item.shipping, item.transactionFees, item.advertising, item.operatingExpenses, item.netProfit,
    ]);
    const content = [header, ...rows].map((row) => row.join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "merchpulse-profit-and-loss-2026.csv";
    document.body.appendChild(link);
    link.click();
    window.setTimeout(() => {
      link.remove();
      URL.revokeObjectURL(url);
    }, 1000);
  }

  async function downloadPdf() {
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF();
    pdf.setFontSize(20);
    pdf.text(`MerchPulse — ${month.month} 2026 P&L`, 16, 20);
    pdf.setFontSize(10);
    pdf.text("Demonstration data · USD", 16, 28);
    const lines = [
      ["Gross revenue", month.grossRevenue], ["Discounts", -month.discounts],
      ["Refunds", -month.refunds], ["Net sales", month.netSales],
      ["Cost of goods sold", -month.cogs], ["Gross profit", month.grossProfit],
      ["Shipping costs", -month.shipping], ["Transaction fees", -month.transactionFees],
      ["Advertising", -month.advertising], ["Operating expenses", -month.operatingExpenses],
      ["Net profit", month.netProfit],
    ];
    lines.forEach(([label, amount], index) => {
      const y = 42 + index * 12;
      pdf.text(String(label), 16, y);
      pdf.text(currency(Number(amount)), 188, y, { align: "right" });
      if (label === "Net sales" || label === "Gross profit" || label === "Net profit") {
        pdf.setDrawColor(220, 220, 230);
        pdf.line(16, y + 3, 188, y + 3);
      }
    });
    pdf.save(`merchpulse-${month.month.toLowerCase()}-pnl.pdf`);
  }

  async function askAssistant(text = question) {
    const prompt = text.trim();
    if (!prompt || answering) return;
    setMessages((items) => [...items, { role: "user", text: prompt }]);
    setQuestion("");
    setAnswering(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: prompt, monthIndex: selectedMonth }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Assistant request failed.");
      setAssistantMode(result.mode);
      setMessages((items) => [...items, { role: "assistant", text: result.answer }]);
    } catch (error) {
      setMessages((items) => [
        ...items,
        { role: "assistant", text: error instanceof Error ? error.message : "Something went wrong. Please try again." },
      ]);
    } finally {
      setAnswering(false);
    }
  }

  async function handleCsvUpload(file?: File) {
    if (!file) return;
    if (file.size > 2_000_000) {
      setCsvStatus("File is too large. Choose a CSV smaller than 2 MB.");
      return;
    }
    try {
      const preview = previewFinancialCsv(await file.text());
      const issues = [
        preview.duplicates ? `${preview.duplicates} duplicate${preview.duplicates === 1 ? "" : "s"}` : "",
        preview.rejectedRows ? `${preview.rejectedRows} invalid row${preview.rejectedRows === 1 ? "" : "s"}` : "",
      ].filter(Boolean);
      setCsvStatus(
        `Preview: ${preview.validRows} valid row${preview.validRows === 1 ? "" : "s"}${issues.length ? `; ${issues.join(", ")}` : ""}. Net amount ${currency(preview.netAmount)}. Nothing was saved.`,
      );
    } catch (error) {
      setCsvStatus(error instanceof Error ? error.message : "Unable to validate this CSV.");
    }
  }

  function toggleTheme() {
    setDarkMode((active) => {
      const next = !active;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  }

  function toggleConnection(name: string) {
    setConnected((items) => items.includes(name) ? items.filter((item) => item !== name) : [...items, name]);
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <a className="brand" href="/welcome">
          <div className="brand-mark"><span /></div>
          <span>merch<span className="brand-light">pulse</span></span>
          <button className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setSidebarOpen(false)}><X size={18} /></button>
        </a>
        <div className="workspace-switcher">
          <div className="workspace-avatar">S</div>
          <div className="workspace-copy"><strong>Studio Goods</strong><span>Demo workspace</span></div>
          <ChevronDown size={15} className="muted-icon" />
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map(({ name, icon: Icon }) => (
            <button key={name} onClick={() => { setView(name); setSidebarOpen(false); }} className={`nav-item ${view === name ? "active" : ""}`}>
              <Icon size={18} strokeWidth={1.8} /><span>{name}</span>
              {name === "Profit & Loss" && <span className="nav-count">12</span>}
            </button>
          ))}
        </nav>
        <div className="nav-label nav-label-spaced">MANAGE</div>
        <nav className="main-nav" aria-label="Manage">
          <button onClick={() => { setView("Integrations"); setSidebarOpen(false); }} className={`nav-item ${view === "Integrations" ? "active" : ""}`}><Link2 size={18} strokeWidth={1.8} /><span>Integrations</span><span className="connected-dot" /></button>
          <button onClick={() => { setView("Settings"); setSidebarOpen(false); }} className={`nav-item ${view === "Settings" ? "active" : ""}`}><Settings size={18} strokeWidth={1.8} /><span>Settings</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-icon"><Zap size={15} fill="currentColor" /></div>
            <div><strong>Demo workspace</strong><span>Sample financial data</span></div>
            <ChevronRight size={15} />
          </div>
          <button className="user-profile" onClick={() => setView("Settings")}>
            <div className="user-avatar">AC</div><div className="user-info"><strong>Alex Chen</strong><span>Owner account</span></div><MoreHorizontal size={17} />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button>
          <div className="breadcrumbs"><span>Studio Goods</span><ChevronRight size={14} /><strong>{view}</strong></div>
          <div className="topbar-actions">
            <div className="data-badge"><span />Demo data</div>
            <button className="icon-button theme-toggle" aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"} onClick={toggleTheme}>{darkMode ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button className="icon-button notification-button" aria-label="Notifications unavailable in demo" title="Notifications are not configured in the demo" disabled><Bell size={18} /><i /></button>
            <div className="top-avatar">AC</div>
          </div>
        </header>

        <div className="page-container">
          <div className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-dot" />YOUR BUSINESS AT A GLANCE</div>
              <h1>{view === "Overview" ? "Good morning, Alex" : view}</h1>
              <p>{view === "Overview" ? "Here’s what’s happening with your store." : view === "Forecast" ? "A clear view of where your business is headed." : view === "Products" ? "See which products are driving your bottom line." : view === "Integrations" ? "Connect your tools and bring your numbers together." : view === "Settings" ? "Manage your workspace preferences." : "A detailed view of your business performance."}</p>
            </div>
            <div className="heading-actions">
              <label className="month-select">
                <span className="sr-only">Report month</span>
                <select value={selectedMonth} onChange={(event) => setSelectedMonth(Number(event.target.value))}>
                  {monthlyPnl.map((item, index) => <option value={index} key={item.month}>{item.month} 2026</option>)}
                </select>
                <ChevronDown size={15} />
              </label>
              <button className="button button-primary" onClick={downloadCsv}><Download size={16} /> Export report</button>
            </div>
          </div>

          {view === "Overview" && <Overview month={month} chartData={chartData} expenseData={expenseData} setView={setView} openAssistant={() => setAssistantOpen(true)} />}
          {view === "Profit & Loss" && <ProfitAndLoss month={month} onCsv={downloadCsv} onPdf={downloadPdf} />}
          {view === "Products" && <ProductsView />}
          {view === "Forecast" && <ForecastView forecast={forecast} scenario={scenario} setScenario={setScenario} />}
          {view === "Integrations" && <IntegrationsView connected={connected} toggleConnection={toggleConnection} onCsvUpload={handleCsvUpload} csvStatus={csvStatus} />}
          {view === "Settings" && <SettingsView darkMode={darkMode} toggleTheme={toggleTheme} />}
          <footer className="footer"><span>© 2026 MerchPulse</span><span><span className="footer-status" /> All systems operational</span><a href="/welcome#how-it-works"><CircleHelp size={14} /> How it works</a></footer>
        </div>
      </main>

      <button className="assistant-fab" onClick={() => setAssistantOpen(true)} aria-label="Open AI financial assistant"><Sparkles size={18} /><span>Ask MerchPulse</span></button>
      {assistantOpen && <div className="assistant-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setAssistantOpen(false); }}>
        <section className="assistant-panel" aria-label="AI financial assistant">
          <div className="assistant-header">
            <div className="assistant-avatar"><Sparkles size={18} /></div>
            <div><strong>MerchPulse AI</strong>            <span><i /> {assistantMode === "claude" ? "Claude · grounded in your data" : assistantMode === "offline" ? "Offline demo · grounded in your data" : "Checking assistant mode…"}</span></div>
            <button className="icon-button" aria-label="Close assistant" onClick={() => setAssistantOpen(false)}><X size={18} /></button>
          </div>
          <div className="assistant-context"><span className="context-check">✓</span> Using {month.month} 2026 financial data <ChevronDown size={14} /></div>
          <div className="chat-messages">
            {messages.map((message, index) => <div key={`${message.role}-${index}`} className={`chat-message ${message.role}`}><div className="chat-avatar">{message.role === "assistant" ? <Sparkles size={14} /> : "AC"}</div><div className="chat-bubble">{message.text}</div></div>)}
            {answering && <div className="chat-message assistant"><div className="chat-avatar"><Sparkles size={14} /></div><div className="chat-bubble typing"><i /><i /><i /></div></div>}
          </div>
          {messages.length === 1 && <div className="suggestion-list"><span>TRY ASKING</span>{["Why did my profit change this month?", "Which products have the best margins?", "Summarise this month’s performance"].map((item) => <button key={item} onClick={() => askAssistant(item)}>{item}<ChevronRight size={14} /></button>)}</div>}
          <form className="assistant-input" onSubmit={(event) => { event.preventDefault(); void askAssistant(); }}>
            <input aria-label="Ask a financial question" placeholder="Ask anything about your business…" value={question} onChange={(event) => setQuestion(event.target.value)} />
            <button type="submit" disabled={answering || !question.trim()} aria-label="Send question"><ChevronRight size={18} /></button>
          </form>
          <div className="assistant-disclaimer"><CircleHelp size={13} /> AI insights are based on your financial data. Verify important decisions.</div>
        </section>
      </div>}
    </div>
  );
}

type MonthSummary = ReturnType<typeof getMonthSummary>;
type ChartDatum = typeof monthlyPnl[number] & { selected: boolean };
type ExpenseDatum = { name: string; value: number; color: string };

function Overview({ month, chartData, expenseData, setView, openAssistant }: {
  month: MonthSummary;
  chartData: ChartDatum[]; expenseData: ExpenseDatum[]; setView: (view: View) => void; openAssistant: () => void;
}) {
  const percentChange = (current: number, previous: number) => previous ? ((current - previous) / previous) * 100 : 0;
  const firstMonth = month.month === month.previous.month;
  const metrics = [
    { title: "Gross revenue", value: currency(month.grossRevenue), change: month.revenueChange, inverse: false, icon: Wallet, tone: "purple", note: firstMonth ? "first sample month" : "vs previous month" },
    { title: "Gross profit", value: currency(month.grossProfit), change: percentChange(month.grossProfit, month.previous.grossProfit), inverse: false, icon: BarChart3, tone: "green", note: `${month.grossMargin.toFixed(1)}% gross margin` },
    { title: "Net profit", value: currency(month.netProfit), change: month.profitChange, inverse: false, icon: Sparkles, tone: "orange", note: `${month.netMargin.toFixed(1)}% net margin` },
    { title: "Cost of goods", value: currency(month.cogs), change: percentChange(month.cogs, month.previous.cogs), inverse: true, icon: Boxes, tone: "blue", note: "this month" },
    { title: "Operating expenses", value: currency(month.operatingExpenses), change: percentChange(month.operatingExpenses, month.previous.operatingExpenses), inverse: true, icon: Settings, tone: "orange", note: "this month" },
    { title: "Advertising spend", value: currency(month.advertising), change: percentChange(month.advertising, month.previous.advertising), inverse: true, icon: Zap, tone: "purple", note: `${(month.advertising / month.netSales * 100).toFixed(1)}% of net sales` },
    { title: "Refunds", value: currency(month.refunds), change: percentChange(month.refunds, month.previous.refunds), inverse: true, icon: ArrowDownRight, tone: "blue", note: `${(month.refunds / month.grossRevenue * 100).toFixed(1)}% of gross revenue` },
  ];
  return <>
    <div className="metric-grid">
      {metrics.map((metric) => {
        const improving = metric.inverse ? metric.change <= 0 : metric.change >= 0;
        return <article className="metric-card" key={metric.title}>
          <div className="metric-top"><span>{metric.title}</span><div className={`metric-icon ${metric.tone}`}><metric.icon size={17} /></div></div>
          <strong className="metric-value">{metric.value}</strong>
          <div className="metric-foot"><span className={`change-pill ${improving ? "positive" : "negative"}`}>{metric.change >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{formatPercent(metric.change)}</span><span>{metric.note}</span></div>
        </article>;
      })}
    </div>

    <div className="content-grid chart-row">
      <section className="panel revenue-panel">
        <div className="panel-heading">
          <div><h2>Revenue & profit</h2><p>Track how your store is performing over time.</p></div>
          <div className="chart-legend"><span><i className="legend-purple" /> Revenue</span><span><i className="legend-mint" /> Net profit</span></div>
        </div>
        <div className="revenue-chart">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 4, left: -18, bottom: 0 }}>
              <defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#635bff" stopOpacity={0.14} /><stop offset="100%" stopColor="#635bff" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="var(--line-soft)" />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "var(--text-faint)", fontSize: 11 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--text-faint)", fontSize: 11 }} tickFormatter={(value: number) => `$${value / 1000}k`} />
              <Tooltip formatter={(value, name) => [currency(Number(value)), name === "grossRevenue" ? "Revenue" : "Net profit"]} labelFormatter={(label) => `${label} 2026`} contentStyle={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 10, fontSize: 12 }} />
              <Area type="monotone" dataKey="grossRevenue" stroke="#635bff" strokeWidth={2.5} fill="url(#revenueFill)" activeDot={{ r: 5 }} />
              <Line type="monotone" dataKey="netProfit" stroke="#29a879" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-footer"><span><i className="chart-foot-dot" /> Showing Jan – Dec 2026</span><button onClick={() => setView("Profit & Loss")}>View P&amp;L <ChevronRight size={14} /></button></div>
      </section>

      <section className="panel breakdown-panel">
        <div className="panel-heading"><div><h2>Expense breakdown</h2><p>{month.month} 2026 · of net sales</p></div></div>
        <div className="donut-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart><Pie data={expenseData} dataKey="value" nameKey="name" innerRadius={66} outerRadius={88} paddingAngle={3} stroke="none">{expenseData.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip formatter={(value) => currency(Number(value))} contentStyle={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 10, fontSize: 12 }} /></PieChart>
          </ResponsiveContainer>
          <div className="donut-center"><span>Total expenses</span><strong>{currency(month.cogs + month.shipping + month.transactionFees + month.advertising + month.operatingExpenses, true)}</strong></div>
        </div>
        <div className="breakdown-legend">{expenseData.map((expense) => <div key={expense.name}><span><i style={{ background: expense.color }} />{expense.name}</span><strong>{currency(expense.value, true)}</strong></div>)}</div>
      </section>
    </div>

    <div className="content-grid bottom-row">
      <section className="panel pnl-preview">
        <div className="panel-heading"><div><h2>Profit &amp; loss</h2><p>A quick look at your {month.month} performance.</p></div><button className="text-button" onClick={() => setView("Profit & Loss")}>Full report <ChevronRight size={14} /></button></div>
        <div className="pnl-rows">
          <PnlLine label="Gross revenue" value={month.grossRevenue} />
          <PnlLine label="Discounts & refunds" value={-(month.discounts + month.refunds)} muted />
          <PnlLine label="Net sales" value={month.netSales} emphasized />
          <PnlLine label="Cost of goods sold" value={-month.cogs} muted />
          <PnlLine label="Gross profit" value={month.grossProfit} emphasized />
          <PnlLine label="Operating costs & ads" value={-(month.shipping + month.transactionFees + month.advertising + month.operatingExpenses)} muted />
          <PnlLine label="Net profit" value={month.netProfit} total />
        </div>
      </section>

      <section className="panel product-preview">
        <div className="panel-heading"><div><h2>Top products</h2><p>By revenue this year.</p></div><button className="text-button" onClick={() => setView("Products")}>All products <ChevronRight size={14} /></button></div>
        <div className="mini-product-list">{products.slice(0, 4).map((product, index) => <div className="mini-product" key={product.sku}><div className={`product-thumb thumb-${index}`}><Package size={17} /></div><div className="mini-product-copy"><strong>{product.name}</strong><span>{product.units.toLocaleString()} units sold</span></div><strong className="mini-product-revenue">{currency(product.revenue, true)}</strong></div>)}</div>
      </section>
    </div>

    <section className="insight-banner">
      <div className="insight-icon"><Sparkles size={19} /></div>
      <div className="insight-copy"><strong>Your monthly financial insight is ready</strong><span>Ask MerchPulse AI to uncover what’s driving your numbers.</span></div>
      <button className="button button-dark" onClick={openAssistant}>Explore insights <ChevronRight size={15} /></button>
    </section>
  </>;
}

function PnlLine({ label, value, muted = false, emphasized = false, total = false }: { label: string; value: number; muted?: boolean; emphasized?: boolean; total?: boolean }) {
  return <div className={`pnl-line ${muted ? "muted" : ""} ${emphasized ? "emphasized" : ""} ${total ? "total" : ""}`}><span>{label}</span><strong>{currency(value)}</strong></div>;
}

function ProfitAndLoss({ month, onCsv, onPdf }: { month: MonthSummary; onCsv: () => void; onPdf: () => Promise<void> }) {
  return <section className="panel full-pnl">
    <div className="panel-heading">
      <div><h2>Monthly profit &amp; loss statement</h2><p>All values in USD · {month.month} 2026</p></div>
      <div className="report-actions"><button className="button button-secondary" onClick={onCsv}><FileSpreadsheet size={15} /> CSV</button><button className="button button-secondary" onClick={() => void onPdf()}><FileText size={15} /> PDF</button></div>
    </div>
    <div className="full-pnl-table">
      <div className="table-header"><span>ACCOUNT</span><span>AMOUNT</span></div>
      <PnlLine label="Gross revenue" value={month.grossRevenue} />
      <PnlLine label="Discounts" value={-month.discounts} muted />
      <PnlLine label="Refunds" value={-month.refunds} muted />
      <PnlLine label="Net sales" value={month.netSales} emphasized />
      <PnlLine label="Cost of goods sold" value={-month.cogs} muted />
      <PnlLine label="Gross profit" value={month.grossProfit} emphasized />
      <PnlLine label="Shipping costs" value={-month.shipping} muted />
      <PnlLine label="Transaction fees" value={-month.transactionFees} muted />
      <PnlLine label="Advertising expenses" value={-month.advertising} muted />
      <PnlLine label="Operating expenses" value={-month.operatingExpenses} muted />
      <PnlLine label="Net profit" value={month.netProfit} total />
    </div>
    <div className="reconciliation-note"><span>✓</span> Reconciled: net profit is calculated from net sales less COGS, shipping, transaction fees, advertising, and operating expenses.</div>
  </section>;
}

function ProductsView() {
  return <section className="panel product-table-panel">
    <div className="panel-heading"><div><h2>Product profitability</h2><p>SKU-level sales and returns · Year to date</p></div><button className="button button-secondary"><Boxes size={15} /> 5 products</button></div>
    <span className="table-scroll-hint">Swipe to see all product metrics</span>
    <div className="product-table-scroll" role="region" aria-label="Product profitability details" tabIndex={0}>
      <div className="data-table product-table">
        <div className="data-table-head"><span>PRODUCT</span><span>UNITS SOLD</span><span>REVENUE</span><span>PRODUCT COST</span><span>GROSS MARGIN</span><span>RETURN RATE</span></div>
        {products.map((product, index) => {
          const margin = ((product.revenue - product.cogs) / product.revenue) * 100;
          const returnRate = (product.returns / product.units) * 100;
          return <div className="data-table-row" key={product.sku}><div className="product-name-cell"><div className={`product-thumb thumb-${index}`}><Package size={17} /></div><div><strong>{product.name}</strong><span>{product.sku}</span></div></div><span>{product.units.toLocaleString()}</span><strong>{currency(product.revenue)}</strong><span>{currency(product.cogs)}</span><div className="margin-cell"><strong>{margin.toFixed(1)}%</strong><div className="margin-track"><i style={{ width: `${margin}%` }} /></div></div><span className={returnRate > 4 ? "warning-text" : ""}>{returnRate.toFixed(1)}%</span></div>;
        })}
      </div>
    </div>
    <div className="table-note">Product costs and sales are synthetic demonstration data.</div>
  </section>;
}

function ForecastView({ forecast, scenario, setScenario }: { forecast: { month: string; revenue: number; expenses: number; profit: number }[]; scenario: Scenario; setScenario: (scenario: Scenario) => void }) {
  const baseline = monthlyPnl.slice(-3).reduce((sum, item) => sum + item.grossRevenue, 0) / 3;
  const firstProjection = forecast[0];
  const scenarioGrowth = { Conservative: "1.5% revenue / 3.0% expenses", Base: "3.5% revenue / 2.5% expenses", Upside: "5.0% revenue / 2.0% expenses" };
  return <>
    <div className="forecast-callout"><div className="forecast-icon"><BarChart3 size={19} /></div><div><strong>{scenario} scenario</strong><span>Based on trailing three-month averages. Month-over-month assumptions: {scenarioGrowth[scenario]}.</span></div><span className="forecast-tag">{scenario.toUpperCase()}</span></div>
    <section className="panel forecast-panel"><div className="panel-heading"><div><h2>3-month outlook</h2><p>Projected revenue, expenses and net profit · USD</p></div><div className="scenario-switch" role="group" aria-label="Forecast scenario">{(["Conservative", "Base", "Upside"] as Scenario[]).map((option) => <button key={option} className={scenario === option ? "selected" : ""} onClick={() => setScenario(option)}>{option}</button>)}</div></div>
      <div className="forecast-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={forecast} margin={{ top: 20, right: 12, left: -10, bottom: 2 }}><CartesianGrid vertical={false} stroke="var(--line-soft)" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "var(--text-faint)", fontSize: 12 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--text-faint)", fontSize: 11 }} tickFormatter={(value: number) => `$${value / 1000}k`} /><Tooltip formatter={(value, name) => [currency(Number(value)), name === "revenue" ? "Revenue" : name === "expenses" ? "Expenses" : "Net profit"]} contentStyle={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 10, fontSize: 12 }} /><Line type="monotone" dataKey="revenue" stroke="#635bff" strokeWidth={2.5} dot={{ r: 4, fill: "#635bff" }} /><Line type="monotone" dataKey="expenses" stroke="#e5a84b" strokeWidth={2.5} dot={{ r: 4, fill: "#e5a84b" }} /><Line type="monotone" dataKey="profit" stroke="#29a879" strokeWidth={2.5} dot={{ r: 4, fill: "#29a879" }} /></LineChart></ResponsiveContainer></div>
      <div className="forecast-summary">{[
        ["Projected revenue", currency(firstProjection.revenue)],
        ["Projected expenses", currency(firstProjection.expenses)],
        ["Net profit", currency(firstProjection.profit)],
        ["Cash flow proxy", currency(firstProjection.profit)],
      ].map(([label, amount]) => <div key={label}><span>{label}</span><strong>{amount}</strong></div>)}</div>
      <div className="forecast-assumption"><CircleHelp size={15} /><span>Assumptions: revenue and expenses start from the last three recorded months ({currency(baseline)} average gross revenue); net sales keep the trailing average of net sales as a share of gross revenue. Cash flow proxy equals projected net profit and excludes tax, inventory timing, payables, receivables, and capital spending.</span></div>
    </section>
  </>;
}

function IntegrationsView({ connected, toggleConnection, onCsvUpload, csvStatus }: {
  connected: string[];
  toggleConnection: (name: string) => void;
  onCsvUpload: (file?: File) => Promise<void>;
  csvStatus: string;
}) {
  const integrations = [
    { name: "Shopify", description: "Orders, discounts, refunds & fees", short: "S", tone: "shopify", category: "STORE" },
    { name: "WooCommerce", description: "Orders and product catalogue", short: "W", tone: "woo", category: "STORE" },
    { name: "Amazon", description: "Marketplace sales and returns", short: "a", tone: "amazon", category: "MARKETPLACE" },
    { name: "Stripe", description: "Payment transactions and fees", short: "S", tone: "stripe", category: "PAYMENTS" },
    { name: "Meta Ads", description: "Advertising spend and campaigns", short: "∞", tone: "meta", category: "ADVERTISING" },
    { name: "Google Ads", description: "Campaign performance and spend", short: "G", tone: "google", category: "ADVERTISING" },
  ];
  return <>
    <div className="integration-notice"><span>i</span><p><strong>Demo environment.</strong> Connections below are simulated and do not access live accounts. CSV financial report exports are available from the Profit &amp; Loss page.</p></div>
    <div className="integration-grid">{integrations.map((item) => <article className="integration-card" key={item.name}><div className="integration-top"><div className={`integration-logo ${item.tone}`}>{item.short}</div><span className="integration-category">{item.category}</span></div><h3>{item.name}</h3><p>{item.description}</p><div className="integration-bottom">{connected.includes(item.name) ? <span className="simulated-connected"><i />Simulated connection</span> : <span className="integration-idle">Not connected</span>}<button className={`button ${connected.includes(item.name) ? "button-secondary" : "button-primary"}`} onClick={() => toggleConnection(item.name)}>{connected.includes(item.name) ? "Disconnect" : "Connect demo"}</button></div></article>)}</div>
    <button className="button button-secondary csv-import" onClick={() => document.getElementById("csv-upload")?.click()}><FileSpreadsheet size={16} /> Import a CSV file <span>Validate a financial data file</span></button>
    <input id="csv-upload" className="sr-only" type="file" accept=".csv,text/csv" onChange={(event) => { void onCsvUpload(event.target.files?.[0]); event.target.value = ""; }} />
    {csvStatus && <p className="csv-status" role="status">{csvStatus}</p>}
  </>;
}

function SettingsView({ darkMode, toggleTheme }: { darkMode: boolean; toggleTheme: () => void }) {
  return <div className="settings-grid"><section className="panel settings-panel"><h2>Workspace</h2><p>Basic details for your demonstration workspace.</p><label>Workspace name<input value="Studio Goods" readOnly /></label><label>Reporting currency<select defaultValue="USD"><option>USD — US Dollar</option><option>EUR — Euro</option><option>GBP — British Pound</option></select></label><div className="setting-item"><div><strong>Appearance</strong><span>Choose your preferred dashboard theme.</span></div><button className="button button-secondary" onClick={toggleTheme}>{darkMode ? <Sun size={15} /> : <Moon size={15} />}{darkMode ? "Light mode" : "Dark mode"}</button></div></section><section className="panel settings-panel"><h2>Data &amp; privacy</h2><p>About the data shown in this workspace.</p><div className="settings-info"><span className="info-check">✓</span><div><strong>Sample data only</strong><p>This workspace uses generated demonstration data. No live commerce accounts are connected.</p></div></div><div className="settings-info"><span className="info-check">✓</span><div><strong>AI privacy</strong><p>Without an API key, assistant responses are generated offline and no data leaves this application.</p></div></div></section></div>;
}
