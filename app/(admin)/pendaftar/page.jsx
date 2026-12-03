"use client";
import { useEffect, useState } from "react";
import { api, fileUrl } from "@/lib/api";
import { useLoad } from "@/lib/useLoad";
import { BOOKING_STATUS, PAYMENT_LABEL, cancelInfo, formatDate, formatRupiah, waLink } from "@/lib/format";
import Modal from "@/components/Modal";
import DetailList from "@/components/DetailList";
import CancelInfoBox from "@/components/CancelInfoBox";
import { useToast } from "@/components/Toast";
import FilterPendaftar from "./FilterPendaftar";
import TabelPendaftar from "./TabelPendaftar";

export default function PendaftarPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useLoad(() => api("/bookings/admin"));
  const [fFacility, setFFacility] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState("info"); // "info" | "edit"
  const [newStatus, setNewStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [sukses, setSukses] = useState(null); // pesan popup berhasil

  const semua = data?.bookings || [];
  const facilities = Array.from(new Set(semua.map((b) => b.facilityName).filter(Boolean)));
  const rows = semua.filter(
    (b) => (!fFacility || b.facilityName === fFacility) && (!fStatus || b.status === fStatus)
  );

  function open(b, m) {
    setSelected(b);
    setMode(m);
    setNewStatus(b.status);
  }

  function close() {
    setSelected(null);
  }

  async function saveStatus() {
    if (!selected) return;
    setSaving(true);
    try {
      await api(`/bookings/${selected.id}/status`, { method: "PATCH", body: { status: newStatus } });
      setSukses(
        `Status pendaftar "${selected.userName}" untuk ${selected.facilityName} berhasil diubah menjadi "${BOOKING_STATUS[newStatus] ?? newStatus}".`
      );
      close();
      reload();
    } catch (e) {
      toast(e.message);
    } finally {
      setSaving(false);
    }
  }

  const lockedByUser = !!cancelInfo(selected || {})?.byUser;
  const wa = selected
    ? waLink(selected.userPhone, `Halo ${selected.userName}, terkait pendaftaran ${selected.facilityName} di Sanggar Asmorobangun.`)
    : "";

  return (
    <div className="a-page">
      <h1 className="a-heading">Pendaftar &amp; Booking</h1>

      <FilterPendaftar
        facilities={facilities}
        fFacility={fFacility}
        fStatus={fStatus}
        onFacilityChange={setFFacility}
        onStatusChange={setFStatus}
      />

      <TabelPendaftar rows={rows} loading={loading} error={error} onOpen={open} />

      {selected && mode === "info" && (
        <Modal title="Detail pendaftar" onClose={close}>
          <DetailList
            rows={[
              ["Nama", selected.userName],
              ["Layanan", selected.facilityName],
              ["Tanggal kunjungan", selected.date ? formatDate(selected.date) : null],
              ["Jumlah peserta", selected.guestCount],
              ["Nominal", selected.amount ? formatRupiah(selected.amount) : null],
              ["Metode bayar", selected.paymentMethod ? PAYMENT_LABEL[selected.paymentMethod] ?? selected.paymentMethod : "Belum dipilih"],
              ["Catatan", selected.notes],
              ["No. HP", selected.userPhone],
              ["Status", BOOKING_STATUS[selected.status] ?? selected.status],
            ]}
          />
          <CancelInfoBox item={selected} nama={selected.facilityName} phone={selected.userPhone} />
          {selected.proofFile ? (
            <a className="a-btn a-btn-ghost a-btn-sm" href={fileUrl(selected.proofFile)} target="_blank" rel="noreferrer">
              Buka bukti bayar
            </a>
          ) : (
            <div className="a-info-empty">
              {selected.paymentMethod === "cash" ? "Tunai: dibayar langsung di sanggar." : "Bukti bayar belum diunggah."}
            </div>
          )}
          <div className="a-modal-foot">
            {wa && <a className="a-btn a-btn-gold" href={wa} target="_blank" rel="noreferrer">WhatsApp pendaftar</a>}
            <button className="a-btn a-btn-ghost" onClick={close}>Tutup</button>
            {!lockedByUser && <button className="a-btn a-btn-primary" onClick={() => setMode("edit")}>Ubah status</button>}
          </div>
        </Modal>
      )}

      {selected && mode === "edit" && lockedByUser && (
        <Modal title="Ubah status pendaftar" onClose={close}>
          <div className="a-change-note">Pendaftaran ini sudah dibatalkan oleh pendaftar, jadi statusnya tidak bisa diubah lagi.</div>
          <CancelInfoBox item={selected} nama={selected.facilityName} phone={selected.userPhone} />
          <div className="a-modal-foot">
            <button className="a-btn a-btn-ghost" onClick={() => setMode("info")}>Lihat detail</button>
            <button className="a-btn a-btn-ghost" onClick={close}>Tutup</button>
          </div>
        </Modal>
      )}

      {selected && mode === "edit" && !lockedByUser && (
        <Modal title="Ubah status pendaftar" onClose={close}>
          <div className="a-info-sub" style={{ marginBottom: 8 }}>
            {selected.userName} · {selected.facilityName}. Setelah bukti bayar dicek dan valid, ubah ke &quot;Menunggu Kedatangan&quot;.
            Ubah ke &quot;Selesai&quot; setelah peserta datang atau kostum dikembalikan.
          </div>
          <div className="a-field">
            <label htmlFor="status-pendaftar">Status</label>
            <select id="status-pendaftar" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
              {Object.entries(BOOKING_STATUS).map(([k, v]) => (
                <option key={k} value={k}>{String(v)}</option>
              ))}
            </select>
          </div>
          <div className="a-modal-foot">
            <button className="a-btn a-btn-ghost" onClick={() => setMode("info")}>Lihat detail</button>
            <button className="a-btn a-btn-ghost" onClick={close}>Batal</button>
            <button className="a-btn a-btn-primary" disabled={saving || newStatus === selected.status} onClick={saveStatus}>
              {saving ? "Menyimpan..." : "Simpan status"}
            </button>
          </div>
        </Modal>
      )}

      {sukses && <SuccessModal message={sukses} onClose={() => setSukses(null)} />}
    </div>
  );
}

function SuccessModal({ title = "Berhasil!", message, buttonLabel = "OK", onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 99999, background: "rgba(40,36,20,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: 475, boxSizing: "border-box", background: "#FEFCE8", border: "1px solid #D4BBA5",
          borderRadius: 24, padding: "32px 40px 30px", textAlign: "center", boxShadow: "0 12px 40px rgba(0,0,0,.3)", color: "#3A2A1A",
        }}
      >
        <div style={{ width: 80, height: 80, borderRadius: "50%", background: "#4E7D4E", margin: "0 auto 18px", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="4 12.5 9.5 18 20 6" />
          </svg>
        </div>
        <h2 style={{ margin: "0 0 10px", fontSize: 22, fontWeight: 700 }}>{title}</h2>
        <p style={{ margin: "0 0 22px", fontSize: 16, lineHeight: 1.5, color: "#5A4A3A" }}>{message}</p>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          style={{ background: "#4E7D4E", color: "#fff", border: "none", borderRadius: 10, padding: "13px 36px", fontSize: 16, fontWeight: 700, cursor: "pointer" }}
        >
          {buttonLabel}
        </button>
      </div>
    </div>
  );
}