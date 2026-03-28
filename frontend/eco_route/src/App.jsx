import { useState, useEffect } from "react";
import axios from "axios";

const G = {
  blue:     "#1a73e8",
  blueBg:   "#e8f0fe",
  green:    "#188038",
  greenBg:  "#e6f4ea",
  red:      "#d93025",
  redBg:    "#fce8e6",
  orange:   "#e37400",
  orangeBg: "#fef7e0",
  gray:     "#5f6368",
  border:   "#dadce0",
  text:     "#202124",
  surface:  "#f8f9fa",
  white:    "#ffffff",
};

export default function App() {
  const [source, setSource]           = useState("");
  const [destination, setDestination] = useState("");
  const [data, setData]               = useState(null);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState("");
  const [stats, setStats]             = useState(null);
  const [activeTab, setActiveTab]     = useState("search"); // search | stats

  useEffect(() => {
    axios.get("http://127.0.0.1:5000/stats")
      .then(res => setStats(res.data))
      .catch(() => {});
  }, [data]); // refresh stats after each search

  const handleSubmit = async () => {
    if (!source.trim() || !destination.trim()) {
      setError("Please enter both cities.");
      return;
    }
    setError(""); setData(null); setLoading(true);
    try {
      const res = await axios.post("http://127.0.0.1:5000/route", { source, destination });
      setData(res.data);
      setActiveTab("search");
    } catch {
      setError("Cannot connect to backend. Make sure Flask is running.");
    } finally {
      setLoading(false);
    }
  };

  const routes    = data?.routes || [];
  const maxCarbon = routes.length ? Math.max(...routes.map(r => r.carbon)) : 1;
  const minCarbon = routes.length ? routes[0].carbon : 0;

  return (
    <div style={{ minHeight: "100vh", background: G.white, fontFamily: "'Google Sans', Roboto, Arial, sans-serif", color: G.text }}>

      {/* Nav */}
      <div style={{
        height: "64px", borderBottom: `1px solid ${G.border}`,
        display: "flex", alignItems: "center", padding: "0 24px",
        gap: "16px", position: "sticky", top: 0, background: G.white, zIndex: 10,
        justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "22px" }}>🌱</span>
          <span style={{ fontSize: "18px", fontWeight: 500 }}>Eco Route</span>
          <span style={{
            fontSize: "11px", background: G.greenBg, color: G.green,
            padding: "3px 10px", borderRadius: "12px", fontWeight: 600,
          }}>BETA</span>
        </div>

        {/* Nav tabs */}
        <div style={{ display: "flex", gap: "4px" }}>
          {["search", "stats"].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{
              padding: "8px 20px", borderRadius: "20px", border: "none",
              background: activeTab === tab ? G.blueBg : "transparent",
              color: activeTab === tab ? G.blue : G.gray,
              fontWeight: activeTab === tab ? 600 : 400,
              cursor: "pointer", fontSize: "14px", fontFamily: "inherit",
              transition: "all 0.15s",
            }}>
              {tab === "search" ? "🗺 Route Planner" : "📊 Community Impact"}
            </button>
          ))}
        </div>

        {/* Live stats pill */}
        {stats && (
          <div style={{
            fontSize: "13px", color: G.green, background: G.greenBg,
            padding: "6px 14px", borderRadius: "20px", fontWeight: 500,
          }}>
            🌍 {stats.estimated_co2_saved} kg CO₂ saved by community
          </div>
        )}
      </div>

      {/* ── SEARCH TAB ── */}
      {activeTab === "search" && (
        <>
          {/* Hero */}
          <div style={{ background: G.surface, borderBottom: `1px solid ${G.border}`, padding: "32px 24px" }}>
            <div style={{ maxWidth: "720px", margin: "0 auto" }}>
              <h1 style={{ fontSize: "26px", fontWeight: 400, margin: "0 0 6px" }}>
                Find the greenest route
              </h1>
              <p style={{ fontSize: "14px", color: G.gray, margin: "0 0 24px" }}>
                Compare carbon footprint across transport modes
              </p>

              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "flex-end" }}>
                <div style={{ flex: 1, minWidth: "180px" }}>
                  <label style={{ fontSize: "12px", color: G.gray, display: "block", marginBottom: "4px" }}>FROM</label>
                  <input value={source} onChange={e => setSource(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleSubmit()}
                    placeholder="e.g. Mumbai" style={inputStyle} />
                </div>
                <div style={{ flex: 1, minWidth: "180px" }}>
                  <label style={{ fontSize: "12px", color: G.gray, display: "block", marginBottom: "4px" }}>TO</label>
                  <input value={destination} onChange={e => setDestination(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleSubmit()}
                    placeholder="e.g. Pune" style={inputStyle} />
                </div>
                <button onClick={handleSubmit} disabled={loading} style={{
                  height: "48px", padding: "0 28px",
                  background: loading ? G.border : G.blue,
                  color: G.white, border: "none", borderRadius: "8px",
                  fontSize: "14px", fontWeight: 500, cursor: loading ? "not-allowed" : "pointer",
                  fontFamily: "inherit", transition: "background 0.15s", whiteSpace: "nowrap",
                }}>
                  {loading ? "Searching…" : "Search Routes"}
                </button>
              </div>

              {error && <p style={{ color: G.red, fontSize: "13px", marginTop: "12px" }}>⚠ {error}</p>}

              {/* Quick search chips from recent */}
              {stats?.recent_searches?.length > 0 && !data && (
                <div style={{ marginTop: "16px" }}>
                  <span style={{ fontSize: "12px", color: G.gray, marginRight: "8px" }}>Recent:</span>
                  {[...new Map(stats.recent_searches.map(r => [`${r.source}-${r.destination}`, r])).values()]
                    .slice(0, 4).map((r, i) => (
                    <button key={i} onClick={() => {
                      setSource(r.source); setDestination(r.destination);
                    }} style={{
                      marginRight: "8px", marginTop: "6px",
                      padding: "5px 14px", borderRadius: "20px",
                      border: `1px solid ${G.border}`, background: G.white,
                      fontSize: "13px", color: G.gray, cursor: "pointer",
                      fontFamily: "inherit",
                    }}>
                      {r.source} → {r.destination}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Results */}
          {data && (
            <div style={{ maxWidth: "720px", margin: "0 auto", padding: "24px" }}>

              {/* Summary */}
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "15px", fontWeight: 500 }}>{data.source} → {data.destination}</span>
                <span style={{ color: G.gray }}>·</span>
                <span style={{ color: G.gray, fontSize: "14px" }}>{data.distance} km</span>
                <span style={{ color: G.gray }}>·</span>
                <span style={{ color: G.green, fontSize: "14px", fontWeight: 500 }}>
                  Save up to {(data.carbon_saved / 1000).toFixed(1)} kg CO₂ by going green
                </span>
              </div>

              {/* Stats chips */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", marginBottom: "24px" }}>
                {[
                  { label: "CO₂ saved vs worst", value: `${(data.carbon_saved / 1000).toFixed(1)} kg`, color: G.green, bg: G.greenBg },
                  { label: "Tree-days of absorption", value: `🌳 ${data.carbon_saved_equiv?.trees_days}`, color: G.green, bg: G.greenBg },
                  { label: "Phone charges avoided", value: `📱 ${data.carbon_saved_equiv?.phone_charges}`, color: G.blue, bg: G.blueBg },
                ].map((s, i) => (
                  <div key={i} style={{ background: s.bg, borderRadius: "12px", padding: "14px 16px", textAlign: "center" }}>
                    <p style={{ margin: 0, fontSize: "18px", fontWeight: 500, color: s.color }}>{s.value}</p>
                    <p style={{ margin: "4px 0 0", fontSize: "11px", color: G.gray }}>{s.label}</p>
                  </div>
                ))}
              </div>

              {/* Route cards */}
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {routes.map((route, i) => {
                  const isEco   = route.carbon === minCarbon;
                  const isWorst = route.carbon === maxCarbon;
                  const pct     = maxCarbon > 0 ? (route.carbon / maxCarbon) * 100 : 0;
                  const extra   = route.carbon - minCarbon;
                  const barColor = isEco ? G.green : isWorst ? G.red : G.orange;

                  return (
                    <div key={i} style={{
                      background: G.white,
                      border: `1px solid ${isEco ? "#ceead6" : G.border}`,
                      borderRadius: "12px", padding: "20px",
                      boxShadow: isEco ? "0 1px 6px rgba(24,128,56,0.12)" : "0 1px 3px rgba(0,0,0,0.06)",
                      transition: "box-shadow 0.2s",
                    }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
                            <span style={{ fontSize: "22px" }}>{route.mode.split(" ")[0]}</span>
                            <span style={{ fontSize: "16px", fontWeight: 500 }}>
                              {route.mode.split(" ").slice(1).join(" ")}
                            </span>
                            {isEco && (
                              <span style={{
                                background: G.greenBg, color: G.green,
                                fontSize: "11px", fontWeight: 600,
                                padding: "2px 10px", borderRadius: "12px",
                              }}>Best eco</span>
                            )}
                            {isWorst && (
                              <span style={{
                                background: G.redBg, color: G.red,
                                fontSize: "11px", fontWeight: 600,
                                padding: "2px 10px", borderRadius: "12px",
                              }}>Highest carbon</span>
                            )}
                          </div>
                          <p style={{ margin: 0, fontSize: "13px", color: G.gray }}>⏱ {route.time_display}</p>
                        </div>

                        <div style={{ textAlign: "right" }}>
                          <p style={{ margin: 0, fontSize: "20px", fontWeight: 500, color: barColor }}>
                            {route.carbon >= 1000
                              ? `${(route.carbon / 1000).toFixed(1)} kg`
                              : `${route.carbon} g`} CO₂
                          </p>
                          {!isEco && extra > 0 && (
                            <p style={{ margin: "2px 0 0", fontSize: "12px", color: G.red }}>
                              +{(extra / 1000).toFixed(1)} kg more than eco
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Animated carbon bar */}
                      <div style={{ marginTop: "14px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                          <span style={{ fontSize: "11px", color: G.gray }}>Carbon footprint</span>
                          <span style={{ fontSize: "11px", color: G.gray }}>{Math.round(pct)}% of worst option</span>
                        </div>
                        <div style={{ height: "6px", background: "#f1f3f4", borderRadius: "3px", overflow: "hidden" }}>
                          <div style={{
                            width: `${pct}%`, height: "100%",
                            background: barColor, borderRadius: "3px",
                            transition: "width 0.8s cubic-bezier(0.4,0,0.2,1)",
                          }} />
                        </div>
                      </div>

                      {/* Equivalents */}
                      <div style={{ display: "flex", gap: "8px", marginTop: "12px", flexWrap: "wrap" }}>
                        {[
                          `🌳 ${route.carbon_equiv?.trees_days} tree-days`,
                          `📱 ${route.carbon_equiv?.phone_charges} charges`,
                          `🚗 = ${route.carbon_equiv?.km_car} km by car`,
                        ].map((eq, j) => (
                          <span key={j} style={{
                            fontSize: "12px", color: G.gray,
                            background: G.surface, padding: "3px 10px",
                            borderRadius: "20px", border: `1px solid ${G.border}`,
                          }}>{eq}</span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <p style={{ fontSize: "12px", color: "#9aa0a6", marginTop: "24px", paddingTop: "16px", borderTop: `1px solid ${G.border}` }}>
                Carbon values based on IPCC 2023 transport emission factors. Live distances via Google Maps API in v2.
              </p>
            </div>
          )}
        </>
      )}

      {/* ── STATS TAB ── */}
      {activeTab === "stats" && (
        <div style={{ maxWidth: "720px", margin: "0 auto", padding: "32px 24px" }}>
          <h2 style={{ fontSize: "22px", fontWeight: 400, marginBottom: "6px" }}>Community Impact</h2>
          <p style={{ color: G.gray, fontSize: "14px", marginBottom: "28px" }}>
            Collective environmental savings across all Eco Route users
          </p>

          {stats ? (
            <>
              {/* Big stats */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "16px", marginBottom: "32px" }}>
                {[
                  { label: "Total route searches", value: stats.total_searches.toLocaleString(), icon: "🔍", color: G.blue, bg: G.blueBg },
                  { label: "Estimated CO₂ saved", value: `${stats.estimated_co2_saved} kg`, icon: "🌍", color: G.green, bg: G.greenBg },
                  { label: "Trees working 1 day", value: `${Math.round(stats.estimated_co2_saved / 0.022)}`, icon: "🌳", color: G.green, bg: G.greenBg },
                  { label: "Phone charges offset", value: `${Math.round(stats.estimated_co2_saved * 200)}`, icon: "📱", color: G.blue, bg: G.blueBg },
                ].map((s, i) => (
                  <div key={i} style={{
                    background: s.bg, borderRadius: "16px",
                    padding: "24px", display: "flex", alignItems: "center", gap: "16px",
                  }}>
                    <span style={{ fontSize: "32px" }}>{s.icon}</span>
                    <div>
                      <p style={{ margin: 0, fontSize: "24px", fontWeight: 600, color: s.color }}>{s.value}</p>
                      <p style={{ margin: "4px 0 0", fontSize: "13px", color: G.gray }}>{s.label}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Popular routes */}
              <h3 style={{ fontSize: "16px", fontWeight: 500, marginBottom: "14px" }}>🔥 Most Searched Routes</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "32px" }}>
                {stats.popular_routes.map((r, i) => {
                  const maxCount = stats.popular_routes[0]?.count || 1;
                  const pct = (r.count / maxCount) * 100;
                  return (
                    <div key={i} style={{
                      background: G.white, border: `1px solid ${G.border}`,
                      borderRadius: "10px", padding: "14px 18px",
                    }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                        <span style={{ fontWeight: 500, fontSize: "14px" }}>
                          {r.source} → {r.destination}
                        </span>
                        <span style={{ fontSize: "13px", color: G.gray }}>{r.count} searches</span>
                      </div>
                      <div style={{ height: "4px", background: "#f1f3f4", borderRadius: "2px" }}>
                        <div style={{
                          width: `${pct}%`, height: "100%",
                          background: G.blue, borderRadius: "2px",
                          transition: "width 0.8s ease",
                        }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Mission note */}
              <div style={{
                background: G.greenBg, borderRadius: "12px",
                padding: "20px 24px", borderLeft: `4px solid ${G.green}`,
              }}>
                <p style={{ margin: "0 0 6px", fontWeight: 500, color: G.green, fontSize: "15px" }}>
                  🌱 Our Mission
                </p>
                <p style={{ margin: 0, fontSize: "13px", color: G.gray, lineHeight: "1.6" }}>
                  Every route search on Eco Route helps commuters make greener choices.
                  By choosing trains over cars, our community collectively reduces urban carbon emissions —
                  one trip at a time. Real-time transit data integration coming in v2.
                </p>
              </div>
            </>
          ) : (
            <p style={{ color: G.gray }}>Loading stats…</p>
          )}
        </div>
      )}
    </div>
  );
}

const inputStyle = {
  width: "100%", height: "48px", padding: "0 16px",
  borderRadius: "8px", border: `1px solid #dadce0`,
  fontSize: "14px", fontFamily: "'Google Sans', Roboto, Arial, sans-serif",
  color: "#202124", outline: "none", boxSizing: "border-box", background: "#fff",
};