import Link from "next/link";
import { ArrowRight, BarChart3, Check, CircleDollarSign, FileText, Sparkles } from "lucide-react";

const features = [
  { icon: BarChart3, title: "Know your real margins", text: "Bring revenue, product costs, refunds, ads and operating expenses into one clear monthly view." },
  { icon: FileText, title: "Close the month faster", text: "Get a reconciled profit and loss statement, then export a shareable CSV or PDF." },
  { icon: Sparkles, title: "Ask better questions", text: "Get grounded answers about performance from your numbers, with sources and transparent calculations." },
];

export default function WelcomePage() {
  return <main className="landing-page">
    <header className="landing-nav">
      <Link className="landing-brand" href="/"><span className="landing-mark"><i /></span>merch<span>pulse</span></Link>
      <nav><a href="#features">Features</a><a href="#how-it-works">How it works</a><Link className="button button-secondary" href="/">Open demo <ArrowRight size={14} /></Link></nav>
    </header>
    <section className="landing-hero">
      <div className="landing-copy">
        <div className="landing-kicker"><span />FINANCIAL CLARITY FOR E-COMMERCE</div>
        <h1>Your store’s numbers,<br /><em>finally in focus.</em></h1>
        <p>MerchPulse turns scattered store finances into a clear picture of profit, performance, and what to do next.</p>
        <div className="landing-cta"><Link className="button button-primary" href="/">Explore the demo <ArrowRight size={16} /></Link><a href="#features">See how it works</a></div>
        <div className="landing-proof"><span><Check size={13} />Monthly P&amp;L</span><span><Check size={13} />Product margins</span><span><Check size={13} />AI financial insights</span></div>
      </div>
      <div className="landing-preview">
        <div className="preview-top"><div><span className="preview-mark">m</span><strong>Studio Goods</strong></div><span className="preview-demo"><i /> DEMO DATA</span></div>
        <div className="preview-title"><div><small>DECEMBER 2026</small><h2>Financial overview</h2></div><span className="preview-period">This month⌄</span></div>
        <div className="preview-metrics"><div><span>Gross revenue</span><strong>$132,800</strong><small className="preview-up">↗ 5.1% vs last month</small></div><div><span>Net profit</span><strong>$36,323</strong><small className="preview-up">↗ 7.0% vs last month</small></div></div>
        <div className="preview-chart">
          <div className="preview-chart-head"><strong>Revenue &amp; profit</strong><span>Jan — Dec</span></div>
          <div className="preview-bars" aria-hidden="true">{[42, 34, 54, 46, 61, 69, 63, 76, 67, 83, 91, 100].map((height, index) => <div key={index}><i style={{ height: `${height}%` }} /><span /></div>)}</div>
          <div className="preview-months"><span>JAN</span><span>MAR</span><span>MAY</span><span>JUL</span><span>SEP</span><span>NOV</span></div>
        </div>
        <div className="preview-note"><span><Sparkles size={14} /></span><div><strong>Profit is trending up</strong><small>Your net margin reached 29.0% this month.</small></div><ArrowRight size={15} /></div>
        <div className="preview-float"><CircleDollarSign size={17} /><div><strong>Everything in one view</strong><span>Revenue to real profit</span></div></div>
      </div>
    </section>
    <section id="features" className="landing-features">
      <div className="landing-section-heading"><span>BUILT FOR THE WAY YOU SELL</span><h2>Less spreadsheet archaeology.<br />More confident decisions.</h2><p>Understand the whole story behind your store’s financial performance.</p></div>
      <div className="landing-feature-grid">{features.map((feature) => <article key={feature.title}><div><feature.icon size={19} /></div><h3>{feature.title}</h3><p>{feature.text}</p></article>)}</div>
    </section>
    <section id="how-it-works" className="landing-bottom"><div><span>START WITH THE DEMO</span><h2>See your finances<br />with fresh eyes.</h2><p>Explore a complete year of reconciled sample data. No setup, store connection, or API key needed.</p><Link className="button button-primary" href="/">Open the interactive dashboard <ArrowRight size={15} /></Link></div><div className="landing-checklist"><span><Check size={15} /> 12 months of sample store data</span><span><Check size={15} /> Reconciled monthly statements</span><span><Check size={15} /> Offline AI assistant mode</span><span><Check size={15} /> CSV and PDF report exports</span></div></section>
    <footer className="landing-footer"><Link className="landing-brand" href="/"><span className="landing-mark"><i /></span>merch<span>pulse</span></Link><span>Illustrative demo data · Not financial advice</span><Link href="/">Open dashboard <ArrowRight size={13} /></Link></footer>
  </main>;
}
