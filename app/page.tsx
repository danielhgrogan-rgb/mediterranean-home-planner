"use client";

import { useEffect, useMemo, useState } from "react";

type RegionKey = "spain" | "france";

type PlanState = {
  savings: number;
  annualSavings: number;
  homePrice: number;
  downPaymentPct: number;
  growthPct: number;
  mortgageRatePct: number;
  mortgageYears: number;
  monthlyIncome: number;
  region: RegionKey;
  includeCar: boolean;
  carBudget: number;
  moveBudget: number;
  reserveBudget: number;
};

type ApiListing = {
  id: string;
  title: string;
  city: string;
  priceEur: number;
  sizeM2: number | null;
  rooms: number | null;
  bathrooms: number | null;
  url: string;
  source: string;
};

type ListingSnapshot = {
  updatedAt: string | null;
  listings: ApiListing[];
};

const DEFAULT_PLAN: PlanState = {
  savings: 7_000,
  annualSavings: 32_000,
  homePrice: 450_000,
  downPaymentPct: 30,
  growthPct: 5,
  mortgageRatePct: 3.5,
  mortgageYears: 25,
  monthlyIncome: 0,
  region: "spain",
  includeCar: true,
  carBudget: 16_000,
  moveBudget: 8_000,
  reserveBudget: 20_000,
};

const REGION_ASSUMPTIONS: Record<
  RegionKey,
  {
    label: string;
    shortLabel: string;
    taxPct: number;
    professionalPct: number;
    taxLabel: string;
    note: string;
  }
> = {
  spain: {
    label: "Coastal Spain",
    shortLabel: "Spain",
    taxPct: 10,
    professionalPct: 2.5,
    taxLabel: "Transfer tax planning reserve",
    note: "Uses Catalonia’s 10% general resale-property transfer tax below €600k, plus a 2.5% planning allowance for legal, notary, registry, valuation and translation work.",
  },
  france: {
    label: "Southern France",
    shortLabel: "France",
    taxPct: 7.5,
    professionalPct: 1.5,
    taxLabel: "Acquisition-fee planning reserve",
    note: "Uses a 7.5% midpoint for acquisition costs on an older home, plus 1.5% for financing, translation and independent advice.",
  },
};

const MARKET_CITIES = [
  {
    city: "Barcelona",
    region: "Catalonia, Spain",
    country: "spain" as RegionKey,
    priceM2: 5269,
    trend: "+7.1% y/y",
    sourceDate: "Jun 2026",
    tone: "cobalt",
    links: [
      [
        "Idealista",
        "https://www.idealista.com/venta-viviendas/barcelona-barcelona/con-precio-hasta_500000/",
      ],
      [
        "Fotocasa",
        "https://www.fotocasa.es/es/comprar/viviendas/barcelona-capital/todas-las-zonas/l",
      ],
    ],
  },
  {
    city: "València",
    region: "Valencian Community, Spain",
    country: "spain" as RegionKey,
    priceM2: 3370,
    trend: "+9.9% y/y",
    sourceDate: "Jun 2026",
    tone: "terracotta",
    links: [
      [
        "Idealista",
        "https://www.idealista.com/venta-viviendas/valencia-valencia/con-precio-hasta_500000/",
      ],
      [
        "Fotocasa",
        "https://www.fotocasa.es/es/comprar/viviendas/valencia-capital/todas-las-zonas/l",
      ],
    ],
  },
  {
    city: "Alicante",
    region: "Costa Blanca, Spain",
    country: "spain" as RegionKey,
    priceM2: 2575,
    trend: "+5.7% y/y",
    sourceDate: "Jun 2026",
    tone: "sage",
    links: [
      [
        "Idealista",
        "https://www.idealista.com/venta-viviendas/alicante-alacant-alicante/con-precio-hasta_500000/",
      ],
      [
        "Kyero",
        "https://www.kyero.com/en/alicante-property-for-sale-0l3",
      ],
    ],
  },
  {
    city: "Nice",
    region: "Côte d’Azur, France",
    country: "france" as RegionKey,
    priceM2: 4800,
    trend: "+1% y/y",
    sourceDate: "Apr 2026",
    tone: "sun",
    links: [
      [
        "SeLoger",
        "https://www.seloger.com/list.htm?projects=2&types=1&natures=1&price=0%2F500000&places=%5B%7B%22inseeCodes%22%3A%5B60088%5D%7D%5D",
      ],
      [
        "Bien’ici",
        "https://www.bienici.com/recherche/achat/nice-06000/appartement?prix-max=500000",
      ],
    ],
  },
  {
    city: "Montpellier",
    region: "Occitanie, France",
    country: "france" as RegionKey,
    priceM2: 3900,
    trend: "market estimate",
    sourceDate: "Jun 2026",
    tone: "lavender",
    links: [
      [
        "SeLoger",
        "https://www.seloger.com/list.htm?projects=2&types=1&natures=1&price=0%2F500000&places=%5B%7B%22inseeCodes%22%3A%5B34172%5D%7D%5D",
      ],
      [
        "Bien’ici",
        "https://www.bienici.com/recherche/achat/montpellier-34000/appartement?prix-max=500000",
      ],
    ],
  },
  {
    city: "Perpignan",
    region: "French Catalonia",
    country: "france" as RegionKey,
    priceM2: 1884,
    trend: "broad estimate",
    sourceDate: "Jul 2026",
    tone: "coral",
    links: [
      [
        "SeLoger",
        "https://www.seloger.com/list.htm?projects=2&types=1&natures=1&price=0%2F500000&places=%5B%7B%22inseeCodes%22%3A%5B66136%5D%7D%5D",
      ],
      [
        "Bien’ici",
        "https://www.bienici.com/recherche/achat/perpignan-66000/appartement?prix-max=500000",
      ],
    ],
  },
];

const APP_BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const formatUsd = (value: number, compact = false) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
    notation: compact ? "compact" : "standard",
  }).format(Number.isFinite(value) ? value : 0);

const formatEur = (value: number, compact = false) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
    notation: compact ? "compact" : "standard",
  }).format(Number.isFinite(value) ? value : 0);

const monthLabel = (months: number) => {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
};

function projectedBalance(
  current: number,
  annualContribution: number,
  annualReturnPct: number,
  months: number,
) {
  const monthlyContribution = annualContribution / 12;
  const monthlyRate = Math.pow(1 + annualReturnPct / 100, 1 / 12) - 1;
  if (Math.abs(monthlyRate) < 0.000001) {
    return current + monthlyContribution * months;
  }
  return (
    current * Math.pow(1 + monthlyRate, months) +
    monthlyContribution *
      ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate)
  );
}

function monthsToGoal(
  current: number,
  target: number,
  annualContribution: number,
  annualReturnPct: number,
) {
  if (current >= target) return 0;
  for (let month = 1; month <= 360; month += 1) {
    if (
      projectedBalance(
        current,
        annualContribution,
        annualReturnPct,
        month,
      ) >= target
    ) {
      return month;
    }
  }
  return 360;
}

function mortgagePayment(principal: number, annualRatePct: number, years: number) {
  const payments = years * 12;
  const monthlyRate = annualRatePct / 100 / 12;
  if (monthlyRate === 0) return principal / payments;
  return (
    (principal * monthlyRate * Math.pow(1 + monthlyRate, payments)) /
    (Math.pow(1 + monthlyRate, payments) - 1)
  );
}

function NumericInput({
  id,
  label,
  value,
  onChange,
  prefix = "$",
  suffix,
  min = 0,
  max,
  step = 1000,
  hint,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  prefix?: string;
  suffix?: string;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
}) {
  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{label}</span>
      <span className="input-shell">
        {prefix ? <span aria-hidden="true">{prefix}</span> : null}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value) || 0)}
        />
        {suffix ? <span aria-hidden="true">{suffix}</span> : null}
      </span>
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

export default function Home() {
  const [plan, setPlan] = useState<PlanState>(DEFAULT_PLAN);
  const [eurPerUsd, setEurPerUsd] = useState(0.8768);
  const [fxDate, setFxDate] = useState("14 Jul 2026");
  const [feed, setFeed] = useState<ListingSnapshot>({
    updatedAt: null,
    listings: [],
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showAllCities, setShowAllCities] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem("harborline-plan-v1");
    if (stored) {
      try {
        setPlan({ ...DEFAULT_PLAN, ...JSON.parse(stored) });
      } catch {
        window.localStorage.removeItem("harborline-plan-v1");
      }
    }

    fetch("https://api.frankfurter.dev/v2/rate/USD/EUR?providers=ECB")
      .then((response) => response.json())
      .then((data) => {
        if (typeof data.rate === "number") setEurPerUsd(data.rate);
        if (data.date) {
          const date = new Date(`${data.date}T12:00:00`);
          setFxDate(
            date.toLocaleDateString("en-US", {
              day: "numeric",
              month: "short",
              year: "numeric",
            }),
          );
        }
      })
      .catch(() => undefined);

    fetch(`${APP_BASE_PATH}/data/listings.json`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (data?.listings) setFeed(data);
      })
      .catch(() => undefined);
  }, []);

  const updatePlan = <K extends keyof PlanState>(key: K, value: PlanState[K]) =>
    setPlan((current) => ({ ...current, [key]: value }));

  const metrics = useMemo(() => {
    const region = REGION_ASSUMPTIONS[plan.region];
    const downPayment = plan.homePrice * (plan.downPaymentPct / 100);
    const purchaseTax = plan.homePrice * (region.taxPct / 100);
    const professionalCosts =
      plan.homePrice * (region.professionalPct / 100);
    const car = plan.includeCar ? plan.carBudget : 0;
    const extras = car + plan.moveBudget + plan.reserveBudget;
    const contractReady = downPayment + purchaseTax + professionalCosts;
    const cashTarget = contractReady + extras;
    const progress = Math.min((plan.savings / cashTarget) * 100, 100);
    const downProgress = Math.min((plan.savings / downPayment) * 100, 100);
    const readyMonths = monthsToGoal(
      plan.savings,
      cashTarget,
      plan.annualSavings,
      plan.growthPct,
    );
    const downMonths = monthsToGoal(
      plan.savings,
      downPayment,
      plan.annualSavings,
      plan.growthPct,
    );
    const mortgagePrincipal = plan.homePrice - downPayment;
    const payment = mortgagePayment(
      mortgagePrincipal,
      plan.mortgageRatePct,
      plan.mortgageYears,
    );
    const incomeShare = plan.monthlyIncome
      ? (payment / plan.monthlyIncome) * 100
      : null;
    const currentBuyingPower = Math.max(
      0,
      (plan.savings - extras) /
        ((plan.downPaymentPct + region.taxPct + region.professionalPct) / 100),
    );

    return {
      region,
      downPayment,
      purchaseTax,
      professionalCosts,
      extras,
      contractReady,
      cashTarget,
      progress,
      downProgress,
      readyMonths,
      downMonths,
      mortgagePrincipal,
      payment,
      incomeShare,
      currentBuyingPower,
    };
  }, [plan]);

  const chartData = useMemo(() => {
    const values = Array.from({ length: 9 }, (_, year) => {
      const months = year * 12;
      return {
        year,
        low: projectedBalance(plan.savings, plan.annualSavings, 0, months),
        base: projectedBalance(
          plan.savings,
          plan.annualSavings,
          plan.growthPct,
          months,
        ),
        high: projectedBalance(plan.savings, plan.annualSavings, 7, months),
      };
    });
    const ceiling = Math.max(
      metrics.cashTarget * 1.15,
      values[values.length - 1].high,
    );
    return { values, ceiling };
  }, [metrics.cashTarget, plan.annualSavings, plan.growthPct, plan.savings]);

  const visibleCities = showAllCities
    ? MARKET_CITIES
    : MARKET_CITIES.filter((city) => city.country === plan.region).slice(0, 3);

  const savePlan = () => {
    window.localStorage.setItem("harborline-plan-v1", JSON.stringify(plan));
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const resetPlan = () => {
    setPlan(DEFAULT_PLAN);
    window.localStorage.removeItem("harborline-plan-v1");
  };

  const maxListingEur = 500_000 * eurPerUsd;
  const relevantListings = feed.listings
    .filter((listing) => listing.priceEur <= maxListingEur)
    .slice(0, 6);

  return (
    <main className="site-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Harborline home">
          <span className="brand-mark">H</span>
          <span>
            <strong>HARBORLINE</strong>
            <small>Mediterranean home plan</small>
          </span>
        </a>
        <nav aria-label="Dashboard sections">
          <a href="#runway">Runway</a>
          <a href="#markets">Markets</a>
          <a href="#briefing">Briefing</a>
        </nav>
        <button
          className="settings-button"
          type="button"
          onClick={() => setSettingsOpen((open) => !open)}
          aria-expanded={settingsOpen}
          aria-controls="planning-controls"
        >
          <span aria-hidden="true">◎</span> Adjust plan
        </button>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <div className="eyebrow-row">
            <span className="eyebrow">20-year service horizon</span>
            <span className="live-pill">
              <i /> FX updated {fxDate}
            </span>
          </div>
          <h1>Your Mediterranean home, <em>in sight.</em></h1>
          <p>
            Track the cash you actually need—not just the apartment price—and
            see when your savings can support a down payment, purchase costs,
            and a confident landing in Europe.
          </p>
        </div>
        <div className="service-card" aria-label="Retirement horizon summary">
          <span>Today</span>
          <strong>14</strong>
          <small>years served</small>
          <div className="service-track">
            <i style={{ width: "70%" }} />
            <b style={{ left: "70%" }}>Now</b>
          </div>
          <div className="service-labels">
            <span>Commissioned</span>
            <span>20-year retirement</span>
          </div>
        </div>
      </section>

      <section className="dashboard-grid" id="runway">
        <article className="panel progress-panel">
          <div className="panel-kicker">
            <span>01 / Cash readiness</span>
            <span>{metrics.region.label}</span>
          </div>

          <div className="progress-core">
            <div
              className="progress-ring"
              style={{ "--progress": `${metrics.progress * 3.6}deg` } as React.CSSProperties}
              role="img"
              aria-label={`${metrics.progress.toFixed(1)} percent funded toward the all-in cash target`}
            >
              <div className="ring-center">
                <span>Funded</span>
                <strong>{metrics.progress.toFixed(1)}%</strong>
                <small>of cash-ready goal</small>
              </div>
            </div>

            <div className="progress-stats">
              <label htmlFor="savings-hero">Apartment fund today</label>
              <div className="hero-input">
                <span>$</span>
                <input
                  id="savings-hero"
                  type="number"
                  min="0"
                  step="1000"
                  value={plan.savings}
                  onChange={(event) =>
                    updatePlan("savings", Number(event.target.value) || 0)
                  }
                  aria-label="Apartment fund saved in US dollars"
                />
              </div>
              <div className="goal-row">
                <span>All-in cash target</span>
                <strong>{formatUsd(metrics.cashTarget)}</strong>
              </div>
              <div className="goal-row muted">
                <span>Still to build</span>
                <strong>
                  {formatUsd(Math.max(0, metrics.cashTarget - plan.savings))}
                </strong>
              </div>
              <button className="primary-button" type="button" onClick={savePlan}>
                {savedNotice ? "Saved on this device ✓" : "Save this checkpoint"}
              </button>
            </div>
          </div>

          <div className="readiness-track" aria-label="Home fund milestones">
            <div className="track-line">
              <i style={{ width: `${metrics.progress}%` }} />
              <b
                className="down-marker"
                style={{
                  left: `${Math.min(
                    (metrics.downPayment / metrics.cashTarget) * 100,
                    96,
                  )}%`,
                }}
              >
                <span>Down payment</span>
              </b>
            </div>
            <div className="track-labels">
              <span>{formatUsd(0)}</span>
              <span>{formatUsd(metrics.downPayment, true)}</span>
              <span>{formatUsd(metrics.cashTarget, true)}</span>
            </div>
          </div>

          <div className="milestone-cards">
            <div>
              <span className="milestone-icon">↗</span>
              <p>Down payment marker</p>
              <strong>{monthLabel(metrics.downMonths)}</strong>
              <small>
                {formatUsd(metrics.downPayment)} at {plan.downPaymentPct}% down
              </small>
            </div>
            <div>
              <span className="milestone-icon warm">⌂</span>
              <p>All-in ready estimate</p>
              <strong>{monthLabel(metrics.readyMonths)}</strong>
              <small>Base case at {plan.growthPct}% annual growth</small>
            </div>
          </div>
        </article>

        <aside
          className={`panel controls-panel ${settingsOpen ? "is-open" : ""}`}
          id="planning-controls"
        >
          <div className="panel-kicker">
            <span>Planning inputs</span>
            <button type="button" onClick={resetPlan}>Reset</button>
          </div>
          <div className="region-toggle" role="group" aria-label="Target region">
            <button
              type="button"
              className={plan.region === "spain" ? "active" : ""}
              onClick={() => updatePlan("region", "spain")}
            >
              Coastal Spain
            </button>
            <button
              type="button"
              className={plan.region === "france" ? "active" : ""}
              onClick={() => updatePlan("region", "france")}
            >
              Southern France
            </button>
          </div>

          <div className="field-grid">
            <NumericInput
              id="home-price"
              label="Apartment price cap"
              value={plan.homePrice}
              onChange={(value) => updatePlan("homePrice", value)}
              min={100000}
              max={500000}
              step={5000}
            />
            <NumericInput
              id="annual-savings"
              label="Annual contribution"
              value={plan.annualSavings}
              onChange={(value) => updatePlan("annualSavings", value)}
              step={1000}
            />
            <NumericInput
              id="down-payment"
              label="Down payment"
              value={plan.downPaymentPct}
              onChange={(value) => updatePlan("downPaymentPct", value)}
              prefix=""
              suffix="%"
              min={20}
              max={60}
              step={5}
              hint="30% is the non-resident Spain baseline."
            />
            <NumericInput
              id="growth-rate"
              label="Planning growth"
              value={plan.growthPct}
              onChange={(value) => updatePlan("growthPct", value)}
              prefix=""
              suffix="%"
              min={0}
              max={10}
              step={0.5}
              hint="Illustrative—not a VFIAX forecast."
            />
          </div>

          <div className="cost-stack">
            <div>
              <span>{metrics.region.taxLabel}</span>
              <strong>{formatUsd(metrics.purchaseTax)}</strong>
              <small>{metrics.region.taxPct}% of price</small>
            </div>
            <div>
              <span>Legal, notary & transaction allowance</span>
              <strong>{formatUsd(metrics.professionalCosts)}</strong>
              <small>{metrics.region.professionalPct}% of price</small>
            </div>
            <label className="toggle-row">
              <span>
                <input
                  type="checkbox"
                  checked={plan.includeCar}
                  onChange={(event) =>
                    updatePlan("includeCar", event.target.checked)
                  }
                />
                <i />
              </span>
              <b>Reliable used car</b>
              <input
                aria-label="Used car budget"
                type="number"
                min="0"
                step="1000"
                value={plan.carBudget}
                disabled={!plan.includeCar}
                onChange={(event) =>
                  updatePlan("carBudget", Number(event.target.value) || 0)
                }
              />
            </label>
            <div>
              <span>Move / setup allowance</span>
              <input
                aria-label="Move and setup allowance"
                type="number"
                min="0"
                step="1000"
                value={plan.moveBudget}
                onChange={(event) =>
                  updatePlan("moveBudget", Number(event.target.value) || 0)
                }
              />
            </div>
            <div>
              <span>Post-close cash reserve</span>
              <input
                aria-label="Post-close cash reserve"
                type="number"
                min="0"
                step="1000"
                value={plan.reserveBudget}
                onChange={(event) =>
                  updatePlan("reserveBudget", Number(event.target.value) || 0)
                }
              />
            </div>
          </div>
          <p className="assumption-note">{metrics.region.note}</p>
        </aside>
      </section>

      <section className="projection-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">02 / Your runway</span>
            <h2>Six years can put the coast within reach.</h2>
          </div>
          <p>
            The range compares 0% growth with a 7% market scenario. Your
            selected {plan.growthPct}% case is the bright marker. No return is
            guaranteed.
          </p>
        </div>

        <div className="projection-grid">
          <article className="projection-chart panel">
            <div className="chart-summary">
              <div>
                <span>Projected at 20 years TIS</span>
                <strong>
                  {formatUsd(
                    projectedBalance(
                      plan.savings,
                      plan.annualSavings,
                      plan.growthPct,
                      72,
                    ),
                  )}
                </strong>
              </div>
              <div className="legend">
                <span><i className="range-key" /> 0–7% range</span>
                <span><i className="base-key" /> Your base case</span>
              </div>
            </div>
            <div className="chart" role="img" aria-label="Savings projection for the next eight years">
              <div
                className="target-line"
                style={{
                  bottom: `${(metrics.cashTarget / chartData.ceiling) * 100}%`,
                }}
              >
                <span>Cash-ready target {formatUsd(metrics.cashTarget, true)}</span>
              </div>
              {chartData.values.map((point) => {
                const low = (point.low / chartData.ceiling) * 100;
                const high = (point.high / chartData.ceiling) * 100;
                const base = (point.base / chartData.ceiling) * 100;
                return (
                  <div className="chart-column" key={point.year}>
                    <div
                      className="scenario-range"
                      style={{ bottom: `${low}%`, height: `${high - low}%` }}
                    />
                    <div className="scenario-dot" style={{ bottom: `${base}%` }}>
                      <span>{formatUsd(point.base, true)}</span>
                    </div>
                    <b>{point.year === 0 ? "Now" : `+${point.year}y`}</b>
                  </div>
                );
              })}
            </div>
          </article>

          <article className="mortgage-card panel">
            <div className="panel-kicker">
              <span>Mortgage lens</span>
              <span>{plan.downPaymentPct}% down</span>
            </div>
            <span className="mortgage-label">Illustrative monthly payment</span>
            <strong className="payment">{formatUsd(metrics.payment)}</strong>
            <span className="payment-eur">
              ≈ {formatEur(metrics.payment * eurPerUsd)} / month at today’s FX
            </span>
            <div className="mortgage-math">
              <div>
                <span>Loan</span>
                <strong>{formatUsd(metrics.mortgagePrincipal)}</strong>
              </div>
              <div>
                <span>Rate</span>
                <strong>{plan.mortgageRatePct}%</strong>
              </div>
              <div>
                <span>Term</span>
                <strong>{plan.mortgageYears} yr</strong>
              </div>
            </div>
            <div className="mortgage-fields">
              <NumericInput
                id="mortgage-rate"
                label="Test interest rate"
                value={plan.mortgageRatePct}
                onChange={(value) => updatePlan("mortgageRatePct", value)}
                prefix=""
                suffix="%"
                min={0}
                max={12}
                step={0.25}
              />
              <NumericInput
                id="monthly-income"
                label="Future net household income"
                value={plan.monthlyIncome}
                onChange={(value) => updatePlan("monthlyIncome", value)}
                step={250}
                hint={
                  metrics.incomeShare === null
                    ? "Optional: unlock payment-to-income check."
                    : `${metrics.incomeShare.toFixed(0)}% would go to this mortgage.`
                }
              />
            </div>
            <div className="fx-warning">
              <span aria-hidden="true">⇄</span>
              <p>
                <strong>Currency stress:</strong> if the euro strengthens 10%
                against the dollar, this payment costs about {formatUsd(metrics.payment * 1.1)} in USD.
              </p>
            </div>
          </article>
        </div>
      </section>

      <section className="markets-section" id="markets">
        <div className="section-heading market-heading">
          <div>
            <span className="eyebrow">03 / Live market windows</span>
            <h2>See what the ceiling buys, city by city.</h2>
          </div>
          <div className="market-actions">
            <span>
              {formatUsd(plan.homePrice)} ≈ {formatEur(plan.homePrice * eurPerUsd)}
            </span>
            <button type="button" onClick={() => setShowAllCities((show) => !show)}>
              {showAllCities ? "Show target region" : "Compare all cities"}
            </button>
          </div>
        </div>

        {relevantListings.length ? (
          <div className="api-feed-block">
            <div className="feed-status">
              <span><i /> Official Idealista API snapshot</span>
              <small>
                Updated {feed.updatedAt ? new Date(feed.updatedAt).toLocaleString() : "recently"}
              </small>
            </div>
            <div className="listing-grid">
              {relevantListings.map((listing) => (
                <a
                  className="listing-card"
                  href={listing.url}
                  target="_blank"
                  rel="noreferrer"
                  key={listing.id}
                >
                  <div className="listing-top">
                    <span>{listing.city}</span>
                    <small>{listing.source}</small>
                  </div>
                  <strong>{formatEur(listing.priceEur)}</strong>
                  <p>{listing.title}</p>
                  <div>
                    {listing.sizeM2 ? <span>{listing.sizeM2} m²</span> : null}
                    {listing.rooms ? <span>{listing.rooms} bd</span> : null}
                    {listing.bathrooms ? <span>{listing.bathrooms} ba</span> : null}
                  </div>
                </a>
              ))}
            </div>
          </div>
        ) : null}

        <div className="city-grid">
          {visibleCities.map((city) => {
            const estimatedM2 = Math.round(
              (plan.homePrice * eurPerUsd) / city.priceM2,
            );
            return (
              <article className={`city-card ${city.tone}`} key={city.city}>
                <div className="city-art">
                  <span>{city.region}</span>
                  <b>{city.city}</b>
                  <div className="sun-disc" />
                  <div className="horizon one" />
                  <div className="horizon two" />
                  <div className="horizon three" />
                </div>
                <div className="city-body">
                  <div>
                    <span>Indicative buying power</span>
                    <strong>≈ {estimatedM2} m²</strong>
                  </div>
                  <div className="market-stat">
                    <span>{formatEur(city.priceM2)} / m²</span>
                    <small>{city.trend} · {city.sourceDate}</small>
                  </div>
                  <div className="portal-links">
                    {city.links.map(([label, href]) => (
                      <a href={href} target="_blank" rel="noreferrer" key={label}>
                        Live on {label} <span aria-hidden="true">↗</span>
                      </a>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <p className="market-disclaimer">
          Portal links open current apartment results; availability changes constantly.
          The in-app feed appears only when an approved Idealista Search API key is connected—no scraping or republishing without permission.
        </p>
      </section>

      <section className="briefing-section" id="briefing">
        <div className="section-heading">
          <div>
            <span className="eyebrow">04 / Pre-move briefing</span>
            <h2>The apartment is only one line of the plan.</h2>
          </div>
          <p>
            Your strongest next moves are about financing eligibility, tax
            residency, and reducing risk as the purchase date gets closer.
          </p>
        </div>

        <div className="briefing-grid">
          <article className="brief-card priority">
            <span>Priority 01</span>
            <h3>Get a non-resident mortgage pre-read 18–24 months out.</h3>
            <p>
              Spain lenders commonly cap non-resident financing at 70%, and
              some second-home products are lower. Pension income, debt, tax
              records, translated documents and the property valuation all
              matter.
            </p>
            <a
              href="https://www.bankinter.com/banca/en/faqs/mortgages/what-mortgages-are-there-for-foreigners-and-non-residents"
              target="_blank"
              rel="noreferrer"
            >
              Bankinter non-resident guidance ↗
            </a>
          </article>
          <article className="brief-card">
            <span>Priority 02</span>
            <h3>Build a glide path out of all-equity risk.</h3>
            <p>
              VFIAX can grow the fund, but a market decline just before closing
              can postpone the move. Consider moving the next 24–36 months of
              required cash toward lower-volatility assets as the date firms up.
            </p>
          </article>
          <article className="brief-card">
            <span>Priority 03</span>
            <h3>Plan the U.S.–Europe tax and currency handoff.</h3>
            <p>
              Model pension taxation, annual property taxes, wealth-reporting
              obligations, healthcare, estate structure and a euro-denominated
              reserve with qualified cross-border professionals.
            </p>
          </article>
          <article className="brief-card">
            <span>Priority 04</span>
            <h3>Inspect the building, not just the apartment.</h3>
            <p>
              Review condominium minutes, planned assessments, energy rating,
              insurance, flood and wildfire exposure, rental restrictions,
              permits, title, liens and accessibility before signing.
            </p>
          </article>
        </div>

        <div className="sources-strip">
          <span>Planning sources</span>
          <a href="https://atc.gencat.cat/es/tributs/itpajd/tpo/tarifes-tipus/" target="_blank" rel="noreferrer">Catalonia tax agency</a>
          <a href="https://www.notaires.fr/en/housing-tax-system/financing/cost-buying-house-conveyancing-fees-0" target="_blank" rel="noreferrer">Notaires de France</a>
          <a href="https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html" target="_blank" rel="noreferrer">ECB exchange rates</a>
          <a href="https://www.idealista.com/sala-de-prensa/informes-precio-vivienda/venta/report/" target="_blank" rel="noreferrer">Idealista price reports</a>
          <a href="https://europa.eu/youreurope/citizens/consumers/financial-products-and-services/mortgages/index_en.htm" target="_blank" rel="noreferrer">EU mortgage guidance</a>
        </div>
      </section>

      <footer>
        <div>
          <strong>HARBORLINE</strong>
          <span>Built for a deliberate Mediterranean chapter.</span>
        </div>
        <p>
          Educational planning tool only. Market returns, exchange rates,
          lending decisions, taxes and transaction costs can change. Confirm
          assumptions with licensed U.S. and local professionals before acting.
        </p>
      </footer>
    </main>
  );
}
