"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

/* ===== Design tokens (sesuai desain UI) ===== */
const CREAM = "#FDFCF0";
const SAND = "#FFF1D3";
const BROWN = "#8B6B5B"; // bulan ini
const DARK = "#341F15"; // bulan lalu / border / teks
const INK = "#2B1810";
const HEAD_FONT = "'Margarine', cursive, sans-serif";

const G = {
  layanan: { name: "Pendaftaran Layanan", main: "#8B6B5B" },
  topeng: { name: "Pesanan Topeng", main: "#341F15" },
  pengguna: { name: "Pengguna Baru", main: "#B89A8A" },
  komunitas: { name: "Forum & Ulasan", main: "#D9A66B" },
};
const ORDER = ["layanan", "topeng", "pengguna", "komunitas"];
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const monthTitle = (ym) => BULAN[Number(ym.slice(5, 7)) - 1] + " " + ym.slice(0, 4);
const pad = (n) => String(n).padStart(2, "0");
const short = (t) => String(t).replace(/\s*\(.*?\)\s*/g, " ").trim();
const dot = (c) => ({ display: "inline-block", width: 14, height: 14, background: c, marginRight: 8, verticalAlign: "middle" });

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const hariDari = (iso) => HARI[new Date(iso + "T00:00:00Z").getUTCDay()];
function rp(n) {
  n = Number(n) || 0;
  if (n >= 1e6) return "Rp " + (n / 1e6).toFixed(1).replace(".", ",") + " jt";
  return "Rp " + n.toLocaleString("id-ID");
}

function todayIso() {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}
function nowMonth() {
  const d = new Date(Date.now() + 7 * 3600 * 1000);
  return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1);
}
function niceMax(n) {
  if (n <= 4) return 4;
  const s = Math.pow(10, Math.floor(Math.log10(n)));
  return Math.ceil(n / s) * s;
}
function wrap(t, max = 12) {
  const lines = [];
  let cur = "";
  for (const w of String(t).split(" ")) {
    if ((cur + " " + w).trim().length > max && cur) {
      lines.push(cur);
      cur = w;
    } else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}
const grow = (i) => ({ transformBox: "fill-box", transformOrigin: "bottom", animation: "growY .6s ease-out both", animationDelay: i * 40 + "ms" });

function Delta({ cur, prev }) {
  const b = { fontSize: 12, fontWeight: 700 };
  if (cur === 0 && prev === 0) return <span style={{ fontSize: 12, opacity: 0.5 }}>–</span>;
  if (prev === 0) return <span style={{ ...b, color: "#059669" }}>baru</span>;
  const p = Math.round(((cur - prev) / prev) * 100);
  if (p === 0) return <span style={{ fontSize: 12, opacity: 0.6 }}>sama</span>;
  return <span style={{ ...b, color: p > 0 ? "#059669" : "#dc2626" }}>{p > 0 ? "▲" : "▼"} {Math.abs(p)}%</span>;
}

function Legend({ items }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14, fontWeight: 700, color: INK }}>
      {items.map((it) => (
        <span key={it.label}><span style={dot(it.color)} />{it.label}</span>
      ))}
    </div>
  );
}

const barBase = (i) => ({ transformOrigin: "bottom", animation: "growY .6s ease-out both", animationDelay: i * 40 + "ms" });
const plot = { display: "flex", alignItems: "flex-end", borderBottom: "2px solid " + INK };
const slotBox = (on) => ({ flex: 1, height: "100%", display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 6, background: on ? SAND : "transparent", borderRadius: 6, cursor: "pointer" });

function CatChart({ cats, hover, setHover }) {
  const max = niceMax(Math.max(1, ...cats.flatMap((c) => [c.total, c.prevTotal])));
  const pct = (v) => (v / max) * 100 + "%";
  return (
    <div style={{ overflowX: "auto", overflowY: "hidden" }}>
      <div style={{ minWidth: cats.length * 64, padding: "0 24px" }}>
        <div style={{ ...plot, height: 200 }}>
          {cats.map((c, i) => (
            <div key={c.key} title={c.label + ": " + rp(c.total) + " bulan ini, " + rp(c.prevTotal) + " bulan lalu"} style={slotBox(hover === c.key)} onMouseEnter={() => setHover(c.key)} onMouseLeave={() => setHover(null)} onClick={() => setHover(c.key)}>
              <div style={{ ...barBase(i), width: 26, maxWidth: "36%", height: pct(c.total), minHeight: c.total > 0 ? 3 : 0, background: BROWN }} />
              <div style={{ ...barBase(i), width: 26, maxWidth: "36%", height: pct(c.prevTotal), minHeight: c.prevTotal > 0 ? 3 : 0, background: DARK }} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex" }}>
          {cats.map((c) => (
            <div key={c.key} style={{ flex: 1, textAlign: "center", fontSize: 11, fontWeight: 700, padding: "8px 3px 0", lineHeight: 1.25, textTransform: "lowercase" }}>
              {short(c.label)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ===== AGENDA HARI INI (sesuai Figma) ===== */
const BADGE = {
  BERLANGSUNG: { bg: "#D6EBDD", fg: "#2F6B4F" },
  MENUNGGU: { bg: "#D9A441", fg: "#5A3A00" },
  "JATUH TEMPO": { bg: "#F8D7DD", fg: "#A3263E" },
  PENUH: { bg: "#F5D0DA", fg: "#A3263E" },
};
function todayLabel() {
  const d = new Date(Date.now() + 7 * 3600 * 1000);
  return d.getUTCDate() + " " + BULAN[d.getUTCMonth()] + " " + d.getUTCFullYear();
}
function Agenda({ items }) {
  return (
    <section style={card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
        <div>
          <h2 style={h2}>Agenda Hari Ini</h2>
          <p style={subtitle}>Kelas, Kunjungan, dan Pengambilan Kostum</p>
        </div>
        <span style={{ fontSize: 12, fontWeight: 700 }}>{todayLabel()}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.length === 0 && <div style={{ fontSize: 13, opacity: 0.6, padding: "6px 0" }}>Belum ada agenda hari ini.</div>}
        {items.map((a, i) => {
          const st = String(a.status || "").toUpperCase();
          const b = BADGE[st] || { bg: "#EADFCB", fg: DARK };
          return (
            <div key={i} style={{ background: SAND, borderRadius: 8, padding: "10px 16px", display: "flex", alignItems: "center", gap: 18 }}>
              <div style={{ fontSize: 18, fontWeight: 700, minWidth: 62 }}>{a.time}</div>
              <div style={{ flex: 1, fontSize: 12, lineHeight: 1.35 }}>
                <div style={{ fontWeight: 700 }}>{a.title}</div>
                <div>{a.place}</div>
              </div>
              {st && <span style={{ background: b.bg, color: b.fg, fontSize: 9, fontWeight: 700, padding: "3px 12px", borderRadius: 4, whiteSpace: "nowrap" }}>{st}</span>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

const card = { background: CREAM, border: "1px solid " + DARK, borderRadius: 12, padding: "20px 24px 24px", marginTop: 24, color: INK };
const panelHead = { display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, marginBottom: 14 };
const h2 = { margin: 0, fontSize: 18, fontWeight: 700, color: "#000", textTransform: "uppercase" };
const subtitle = { margin: "2px 0 0", fontSize: 12 };
const nav = { border: "1px solid " + DARK, background: CREAM, color: DARK, borderRadius: 10, padding: "7px 14px", cursor: "pointer", fontSize: 14, fontWeight: 600 };

export default function StatistikPage() {
  const [month, setMonth] = useState(nowMonth());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hc, setHc] = useState(null);

  useEffect(() => {
    let off = false;
    setLoading(true);
    setError("");
    api("/admin/stats/pendapatan?month=" + month)
      .then((j) => {
        if (off) return;
        if (!j || !Array.isArray(j.categories) || !Array.isArray(j.dates)) {
          throw new Error("Data diagram belum tersedia. Pastikan endpoint /stats/pendapatan sudah ditambahkan ke stats.routes.ts dan backend sudah di-restart.");
        }
        setData(j);
      })
      .catch((e) => {
        if (off) return;
        setData(null);
        setError((e && e.message) || "Gagal memuat diagram.");
      })
      .finally(() => !off && setLoading(false));
    return () => {
      off = true;
    };
  }, [month]);

  const st = useMemo(() => {
    if (!data || !Array.isArray(data.categories) || !Array.isArray(data.dates)) return null;
    const cats = data.categories.filter((c) => c.group !== "komunitas" && !/forum|ulasan/i.test(String(c.label ?? ""))).map((c) => {
      const grp = G[c.group] ? c.group : "layanan";
      return {
        ...c,
        group: grp,
        label: String(c.label ?? "-"),
        daily: Array.isArray(c.daily) ? c.daily : [],
        total: Number(c.total) || 0,
        prevTotal: Number(c.prevTotal) || 0,
      };
    });
    const total = cats.reduce((s, c) => s + c.total, 0);
    const prevTotal = cats.reduce((s, c) => s + c.prevTotal, 0);
    const top = [...cats].sort((a, b) => b.total - a.total)[0];
    const perDay = data.dates.map((date, i) => ({
      date,
      sum: cats.reduce((x, c) => x + (Number(c.daily[i]) || 0), 0),
    }));
    const busiest = perDay.reduce((a, b) => (b.sum > a.sum ? b : a), perDay[0]);
    return { cats, total, prevTotal, top, perDay, busiest };
  }, [data]);

  const shift = (n) => {
    const d = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + n, 1));
    setMonth(d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1));
  };
  const isNow = month >= nowMonth();

  const cards = st
    ? [
        { t: "PENDAPATAN BULAN INI", v: rp(st.total) },
        { t: "LAYANAN TERLARIS", v: st.top && st.top.total > 0 ? short(st.top.label) : "-", s: 1 },
        { t: "HARI TERRAMAI", v: st.busiest && st.busiest.sum > 0 ? "Tanggal " + Number(st.busiest.date.slice(8)) : "-", s: 1 },
        { t: "RATA-RATA / HARI", v: rp(st.total / data.dates.length) },
      ]
    : [];

  return (
    <div className="stat-page" style={{ padding: "24px", maxWidth: "100%", margin: "0 auto", color: INK }}>
      <style>{"@keyframes growY{from{transform:scaleY(0)}to{transform:scaleY(1)}}.stat-page,.stat-page *{box-sizing:border-box}"}</style>

      {/* Header: judul */}
      <header style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 14, marginBottom: 8 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: HEAD_FONT, fontWeight: "normal", fontSize: 32, color: DARK, lineHeight: 1.2 }}>Diagram Keuangan</h1>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button style={nav} onClick={() => shift(-1)} aria-label="Bulan sebelumnya">‹</button>
          <input type="month" value={month} max={nowMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} style={{ ...nav, cursor: "text" }} />
          <button style={{ ...nav, opacity: isNow ? 0.4 : 1 }} disabled={isNow} onClick={() => shift(1)} aria-label="Bulan berikutnya">›</button>
        </div>
      </header>

      {error && <div style={{ marginTop: 16, padding: 14, borderRadius: 10, background: "#fef2f2", color: "#b91c1c", fontSize: 14 }}>{error}</div>}
      {loading && !data && <div style={{ marginTop: 20, opacity: 0.6 }}>Memuat diagram...</div>}

      {data && st && (
        <div style={{ opacity: loading ? 0.6 : 1, transition: "opacity .2s" }}>
          <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, marginTop: 24 }}>
            {cards.map((s) => (
              <div key={s.t} style={{ background: CREAM, border: "1px solid " + DARK, borderRadius: 12, padding: "12px 12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ fontSize: 11 }}>{s.t}</div>
                <div style={{ fontSize: s.s ? 17 : 22, fontWeight: 600, lineHeight: 1.15, color: INK }}>{s.v}</div>
              </div>
            ))}
          </section>

          <Agenda items={Array.isArray(data.agenda) ? data.agenda : []} />

          <section style={card}>
            <div style={panelHead}>
              <div>
                <h2 style={h2}>Perbandingan Pendapatan Layanan</h2>
                <p style={subtitle}>Tari, karawitan, kostum, edukasi, topeng, dan pengguna</p>
                <p style={subtitle}>Perbandingan dalam 1 bulan</p>
              </div>
              <Legend items={[{ label: "Bulan ini", color: BROWN }, { label: "Bulan lalu", color: DARK }]} />
            </div>
            <div key="c">
              <CatChart cats={st.cats} hover={hc} setHover={setHc} />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}