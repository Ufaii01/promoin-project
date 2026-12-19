import { Check, ChevronLeft, Flag, MapPin, Pencil, Plus, Sparkles, Store, Tag, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { adminApi, type AdminBrand, type AdminPromo, type AdminPromoPayload, type AdminReportDetail, type AdminReportSummary, type PromoStatus } from "../api/admin";
import { catalogApi } from "../api/catalog";
import { ApiError } from "../api/client";
import type { Category, PaymentMethod, PromoChannel, PromoType, ReportAction, ReportCause, ReportReason, ReportStatus } from "../api/types";
import { useToast } from "../components/Toast";
import { formatDate, formatPeriod, PROMO_TYPE_LABEL } from "../lib/format";
import "./admin.css";

type AdminTab = "promos" | "brands" | "reports" | "review";

const STATUS_LABEL: Record<PromoStatus, string> = {
  DRAFT: "Draf",
  PUBLISHED: "Tayang",
  ARCHIVED: "Arsip",
  REMOVED: "Dihapus",
};

export function AdminPage() {
  const [tab, setTab] = useState<AdminTab>("promos");
  const [categories, setCategories] = useState<Category[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [brands, setBrands] = useState<AdminBrand[]>([]);

  async function loadMeta() {
    const [cats, pms, brs] = await Promise.all([
      catalogApi.categories(),
      catalogApi.paymentMethods(),
      adminApi.brands(),
    ]);
    setCategories(cats);
    setPaymentMethods(pms);
    setBrands(brs);
  }

  useEffect(() => {
    loadMeta().catch(() => {});
  }, []);

  return (
    <div className="container page stack">
      <div className="admin-head">
        <div>
          <h1>Panel admin</h1>
          <p className="muted">Kelola promo, brand, dan cabang Promoin.</p>
        </div>
        <div className="admin-tabs" role="tablist" aria-label="Menu admin">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "promos"}
            className={`btn ${tab === "promos" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setTab("promos")}
          >
            <Tag size={16} aria-hidden="true" />
            Promo
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "brands"}
            className={`btn ${tab === "brands" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setTab("brands")}
          >
            <Store size={16} aria-hidden="true" />
            Brand & Cabang
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "reports"}
            className={`btn ${tab === "reports" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setTab("reports")}
          >
            <Flag size={16} aria-hidden="true" />
            Laporan
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "review"}
            className={`btn ${tab === "review" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setTab("review")}
          >
            <Sparkles size={16} aria-hidden="true" />
            Tinjauan AI
          </button>
        </div>
      </div>

      {tab === "promos" ? (
        <PromosSection brands={brands} categories={categories} paymentMethods={paymentMethods} />
      ) : tab === "brands" ? (
        <BrandsSection brands={brands} categories={categories} onChanged={loadMeta} />
      ) : tab === "reports" ? (
        <ReportsSection />
      ) : (
        <ReviewSection brands={brands} categories={categories} paymentMethods={paymentMethods} />
      )}
    </div>
  );
}

function PromosSection({
  brands,
  categories,
  paymentMethods,
}: {
  brands: AdminBrand[];
  categories: Category[];
  paymentMethods: PaymentMethod[];
}) {
  const toast = useToast();
  const [status, setStatus] = useState<PromoStatus | "">("");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<AdminPromo[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AdminPromo | "new" | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await adminApi.promos({ status, q: q.trim() || undefined, limit: 50 });
      setItems(res.data);
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [status, q]); // eslint-disable-line react-hooks/exhaustive-deps

  async function changeStatus(id: number, next: PromoStatus) {
    try {
      const updated = await adminApi.updatePromoStatus(id, next);
      setItems((prev) => prev.map((p) => (p.id === id ? updated : p)));
      toast(`Status diubah ke ${STATUS_LABEL[next]}`);
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  async function removePromo(promo: AdminPromo) {
    if (!window.confirm(`Hapus promo "${promo.title}"?`)) return;
    try {
      await adminApi.deletePromo(promo.id);
      setItems((prev) => prev.filter((p) => p.id !== promo.id));
      toast("Promo dihapus");
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  return (
    <section className="stack">
      <div className="admin-toolbar glass">
        <div className="admin-filters">
          <select
            className="input"
            aria-label="Filter status promo"
            value={status}
            onChange={(e) => setStatus(e.target.value as PromoStatus | "")}
          >
            <option value="">Semua status</option>
            <option value="DRAFT">Draf</option>
            <option value="PUBLISHED">Tayang</option>
            <option value="ARCHIVED">Arsip</option>
            <option value="REMOVED">Dihapus</option>
          </select>
          <input
            type="search"
            className="input"
            placeholder="Cari judul atau brand..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Cari promo"
          />
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing("new")}>
          <Plus size={16} aria-hidden="true" />
          Tambah promo
        </button>
      </div>

      {editing && (
        <PromoForm
          promo={editing === "new" ? null : editing}
          brands={brands}
          categories={categories}
          paymentMethods={paymentMethods}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}

      {loading ? (
        <div className="skeleton" style={{ height: 220, borderRadius: 22 }} />
      ) : items.length === 0 ? (
        <div className="glass panel empty">
          <p className="muted">Tidak ada promo yang cocok.</p>
        </div>
      ) : (
        <div className="admin-table-wrap glass">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Promo</th>
                <th>Jenis</th>
                <th>Periode</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td>
                    <p className="muted" style={{ fontSize: 12 }}>{p.brand.name}</p>
                    <strong>{p.title}</strong>
                  </td>
                  <td>
                    <span className={`badge type-${p.type}`}>{PROMO_TYPE_LABEL[p.type]}</span>
                  </td>
                  <td className="muted">{formatPeriod(p.startsAt, p.endsAt)}</td>
                  <td>
                    <select
                      className="input admin-status-select"
                      aria-label={`Ubah status ${p.title}`}
                      value={p.status}
                      onChange={(e) => changeStatus(p.id, e.target.value as PromoStatus)}
                    >
                      <option value="DRAFT">Draf</option>
                      <option value="PUBLISHED">Tayang</option>
                      <option value="ARCHIVED">Arsip</option>
                      <option value="REMOVED">Dihapus</option>
                    </select>
                  </td>
                  <td>
                    <div className="row">
                      <button type="button" className="btn btn-ghost" onClick={() => setEditing(p)} aria-label={`Edit ${p.title}`}>
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                      <button type="button" className="btn btn-ghost" onClick={() => removePromo(p)} aria-label={`Hapus ${p.title}`}>
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function PromoForm({
  promo,
  brands,
  categories,
  paymentMethods,
  onCancel,
  onSaved,
}: {
  promo: AdminPromo | null;
  brands: AdminBrand[];
  categories: Category[];
  paymentMethods: PaymentMethod[];
  onCancel: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [brandId, setBrandId] = useState<number>(promo?.brand.id ?? brands[0]?.id ?? 0);
  const [categoryId, setCategoryId] = useState<number>(promo?.category.id ?? categories[0]?.id ?? 0);
  const [title, setTitle] = useState(promo?.title ?? "");
  const [headline, setHeadline] = useState(promo?.headline ?? "");
  const [type, setType] = useState<PromoType>(promo?.type ?? "PERCENT_DISCOUNT");
  const [status, setStatus] = useState<PromoStatus>(promo?.status ?? "DRAFT");
  const [channel, setChannel] = useState<PromoChannel>(promo?.channel ?? "ALL");
  const [discountPercent, setDiscountPercent] = useState(promo?.discountPercent?.toString() ?? "");
  const [buyQuantity, setBuyQuantity] = useState(promo?.buyQuantity?.toString() ?? "");
  const [freeQuantity, setFreeQuantity] = useState(promo?.freeQuantity?.toString() ?? "");
  const [cashbackPercent, setCashbackPercent] = useState(promo?.cashbackPercent?.toString() ?? "");
  const [maxCashback, setMaxCashback] = useState(promo?.maxCashback?.toString() ?? "");
  const [normalPrice, setNormalPrice] = useState(promo?.normalPrice?.toString() ?? "");
  const [promoPrice, setPromoPrice] = useState(promo?.promoPrice?.toString() ?? "");
  const [minPurchase, setMinPurchase] = useState(promo?.minPurchase?.toString() ?? "");
  const [minPeople, setMinPeople] = useState(promo?.minPeople?.toString() ?? "");
  const [startsAt, setStartsAt] = useState(
    promo ? promo.startsAt.slice(0, 10) : new Date().toISOString().slice(0, 10),
  );
  const [endsAt, setEndsAt] = useState(
    promo ? promo.endsAt.slice(0, 10) : new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10),
  );
  const [allBranches, setAllBranches] = useState(promo?.allBranches ?? true);
  const [branchIds, setBranchIds] = useState<number[]>(promo?.branches.map((b) => b.id) ?? []);
  const [paymentMethodIds, setPaymentMethodIds] = useState<number[]>(promo?.paymentMethods.map((m) => m.id) ?? []);
  const [termsText, setTermsText] = useState(promo?.terms.join("\n") ?? "");
  const [sourceUrl, setSourceUrl] = useState(promo?.sourceUrl ?? "");

  const selectedBrand = brands.find((b) => b.id === brandId);
  const toInt = (s: string) => (s.trim() === "" ? null : Number(s));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: AdminPromoPayload = {
        brandId,
        categoryId,
        title: title.trim(),
        headline: headline.trim(),
        type,
        status,
        channel,
        discountPercent: toInt(discountPercent),
        buyQuantity: toInt(buyQuantity),
        freeQuantity: toInt(freeQuantity),
        cashbackPercent: toInt(cashbackPercent),
        maxCashback: toInt(maxCashback),
        normalPrice: toInt(normalPrice),
        promoPrice: toInt(promoPrice),
        minPurchase: toInt(minPurchase),
        minPeople: toInt(minPeople),
        startsAt: `${startsAt}T00:00:00+07:00`,
        endsAt: `${endsAt}T23:59:59+07:00`,
        allBranches,
        branchIds: allBranches ? [] : branchIds,
        paymentMethodIds,
        terms: termsText.split("\n").map((s) => s.trim()).filter(Boolean),
        sourceUrl: sourceUrl.trim() || null,
      };
      if (promo) {
        await adminApi.updatePromo(promo.id, payload);
        toast("Promo diperbarui");
      } else {
        await adminApi.createPromo(payload);
        toast("Promo dibuat");
      }
      onSaved();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Gagal menyimpan promo", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="glass panel stack admin-form" onSubmit={submit}>
      <h2>{promo ? "Edit promo" : "Tambah promo baru"}</h2>
      <div className="admin-form-grid">
        <label className="field">
          <span>Brand</span>
          <select className="input" value={brandId} onChange={(e) => { setBrandId(Number(e.target.value)); setBranchIds([]); }} required>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Kategori</span>
          <select className="input" value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))} required>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Judul promo</span>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label className="field">
          <span>Headline singkat</span>
          <input className="input" value={headline} onChange={(e) => setHeadline(e.target.value)} required />
        </label>
        <label className="field">
          <span>Jenis promo</span>
          <select className="input" value={type} onChange={(e) => setType(e.target.value as PromoType)}>
            <option value="PERCENT_DISCOUNT">Diskon (%)</option>
            <option value="BUY_X_GET_Y">Beli X Gratis Y</option>
            <option value="CASHBACK">Cashback</option>
            <option value="SPECIAL_PRICE">Harga spesial</option>
          </select>
        </label>
        <label className="field">
          <span>Status</span>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value as PromoStatus)}>
            <option value="DRAFT">Draf</option>
            <option value="PUBLISHED">Tayang</option>
            <option value="ARCHIVED">Arsip</option>
          </select>
        </label>
        <label className="field">
          <span>Tanggal mulai</span>
          <input type="date" className="input" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
        </label>
        <label className="field">
          <span>Tanggal berakhir</span>
          <input type="date" className="input" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} required />
        </label>
        <label className="field">
          <span>Layanan</span>
          <select className="input" value={channel} onChange={(e) => setChannel(e.target.value as PromoChannel)}>
            <option value="ALL">Semua layanan</option>
            <option value="DINE_IN">Makan di tempat</option>
            <option value="TAKE_AWAY">Bawa pulang</option>
            <option value="DELIVERY">Pesan antar</option>
            <option value="ONLINE">Online</option>
          </select>
        </label>
        <label className="field">
          <span>Harga normal (Rp)</span>
          <input type="number" min={0} className="input" value={normalPrice} onChange={(e) => setNormalPrice(e.target.value)} />
        </label>
        {type === "PERCENT_DISCOUNT" && (
          <label className="field">
            <span>Diskon (%)</span>
            <input type="number" min={1} max={100} className="input" value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} />
          </label>
        )}
        {type === "BUY_X_GET_Y" && (
          <>
            <label className="field">
              <span>Beli (X)</span>
              <input type="number" min={1} className="input" value={buyQuantity} onChange={(e) => setBuyQuantity(e.target.value)} />
            </label>
            <label className="field">
              <span>Gratis (Y)</span>
              <input type="number" min={1} className="input" value={freeQuantity} onChange={(e) => setFreeQuantity(e.target.value)} />
            </label>
          </>
        )}
        {type === "CASHBACK" && (
          <>
            <label className="field">
              <span>Cashback (%)</span>
              <input type="number" min={1} max={100} className="input" value={cashbackPercent} onChange={(e) => setCashbackPercent(e.target.value)} />
            </label>
            <label className="field">
              <span>Maks. cashback (Rp)</span>
              <input type="number" min={0} className="input" value={maxCashback} onChange={(e) => setMaxCashback(e.target.value)} />
            </label>
          </>
        )}
        {type === "SPECIAL_PRICE" && (
          <label className="field">
            <span>Harga promo (Rp)</span>
            <input type="number" min={0} className="input" value={promoPrice} onChange={(e) => setPromoPrice(e.target.value)} />
          </label>
        )}
        <label className="field">
          <span>Minimal belanja (Rp)</span>
          <input type="number" min={0} className="input" value={minPurchase} onChange={(e) => setMinPurchase(e.target.value)} />
        </label>
        <label className="field">
          <span>Minimal orang</span>
          <input type="number" min={1} className="input" value={minPeople} onChange={(e) => setMinPeople(e.target.value)} />
        </label>
        <label className="field">
          <span>URL sumber asli</span>
          <input type="url" className="input" placeholder="https://..." value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} />
        </label>
      </div>

      <div className="stack">
        <span className="field-label">Metode pembayaran</span>
        <div className="check-chips">
          {paymentMethods.map((pm) => {
            const checked = paymentMethodIds.includes(pm.id);
            return (
              <label key={pm.id} className={`check-chip${checked ? " active" : ""}`}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setPaymentMethodIds((prev) => (checked ? prev.filter((x) => x !== pm.id) : [...prev, pm.id]))
                  }
                />
                <span>{pm.name}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="stack">
        <label className="row" style={{ cursor: "pointer" }}>
          <input type="checkbox" checked={allBranches} onChange={(e) => setAllBranches(e.target.checked)} />
          <span>Berlaku di semua cabang brand</span>
        </label>
        {!allBranches && selectedBrand && (
          <div className="check-chips">
            {selectedBrand.branches.map((b) => {
              const checked = branchIds.includes(b.id);
              return (
                <label key={b.id} className={`check-chip${checked ? " active" : ""}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setBranchIds((prev) => (checked ? prev.filter((x) => x !== b.id) : [...prev, b.id]))
                    }
                  />
                  <span>{b.name}</span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      <label className="field">
        <span>Syarat & ketentuan (satu baris per poin)</span>
        <textarea className="input" rows={3} value={termsText} onChange={(e) => setTermsText(e.target.value)} />
      </label>

      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Menyimpan..." : "Simpan promo"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Batal
        </button>
      </div>
    </form>
  );
}

function BrandsSection({
  brands,
  categories,
  onChanged,
}: {
  brands: AdminBrand[];
  categories: Category[];
  onChanged: () => Promise<void>;
}) {
  const toast = useToast();
  const [showNewBrand, setShowNewBrand] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id ?? 1);
  const [branchBrandId, setBranchBrandId] = useState<number | null>(null);
  const [branchName, setBranchName] = useState("");
  const [branchAddress, setBranchAddress] = useState("");
  const [branchCity, setBranchCity] = useState("");

  async function submitBrand(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminApi.createBrand({ name: name.trim(), slug: slug.trim(), categoryId });
      toast("Brand ditambahkan");
      setName("");
      setSlug("");
      setShowNewBrand(false);
      await onChanged();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  async function submitBranch(e: React.FormEvent) {
    e.preventDefault();
    if (!branchBrandId) return;
    try {
      await adminApi.createBranch(branchBrandId, {
        name: branchName.trim(),
        address: branchAddress.trim(),
        city: branchCity.trim(),
      });
      toast("Cabang ditambahkan");
      setBranchBrandId(null);
      setBranchName("");
      setBranchAddress("");
      setBranchCity("");
      await onChanged();
    } catch (err) {
      toast((err as Error).message, "error");
    }
  }

  return (
    <section className="stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2>Daftar brand ({brands.length})</h2>
        <button type="button" className="btn btn-primary" onClick={() => setShowNewBrand((v) => !v)}>
          <Plus size={16} aria-hidden="true" />
          Tambah brand
        </button>
      </div>

      {showNewBrand && (
        <form className="glass panel stack" onSubmit={submitBrand}>
          <h3>Brand baru</h3>
          <div className="admin-form-grid">
            <label className="field">
              <span>Nama brand</span>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
            <label className="field">
              <span>Slug URL</span>
              <input className="input" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="kopi-senja" required />
            </label>
            <label className="field">
              <span>Kategori</span>
              <select className="input" value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="row">
            <button type="submit" className="btn btn-primary">Simpan brand</button>
            <button type="button" className="btn btn-ghost" onClick={() => setShowNewBrand(false)}>Batal</button>
          </div>
        </form>
      )}

      {branchBrandId && (
        <form className="glass panel stack" onSubmit={submitBranch}>
          <h3>Tambah cabang untuk {brands.find((b) => b.id === branchBrandId)?.name}</h3>
          <div className="admin-form-grid">
            <label className="field">
              <span>Nama cabang</span>
              <input className="input" value={branchName} onChange={(e) => setBranchName(e.target.value)} required />
            </label>
            <label className="field">
              <span>Alamat</span>
              <input className="input" value={branchAddress} onChange={(e) => setBranchAddress(e.target.value)} required />
            </label>
            <label className="field">
              <span>Kota</span>
              <input className="input" value={branchCity} onChange={(e) => setBranchCity(e.target.value)} required />
            </label>
          </div>
          <div className="row">
            <button type="submit" className="btn btn-primary">Simpan cabang</button>
            <button type="button" className="btn btn-ghost" onClick={() => setBranchBrandId(null)}>Batal</button>
          </div>
        </form>
      )}

      <div className="admin-brand-grid">
        {brands.map((b) => (
          <article key={b.id} className="glass panel stack">
            <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <span className="badge badge-neutral">{b.category.name}</span>
                <h3 style={{ marginTop: 6 }}>{b.name}</h3>
                <p className="muted" style={{ fontSize: 13 }}>/{b.slug} · {b._count.promos} promo</p>
              </div>
              <button type="button" className="btn btn-ghost" onClick={() => setBranchBrandId(b.id)}>
                <Plus size={15} aria-hidden="true" />
                Cabang
              </button>
            </div>
            {b.branches.length > 0 && (
              <ul className="admin-branch-list">
                {b.branches.map((br) => (
                  <li key={br.id}>
                    <MapPin size={14} aria-hidden="true" />
                    <span>
                      <strong>{br.name}</strong> — {br.city}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

const REASON_LABEL: Record<ReportReason, string> = {
  NOT_MATCHING: "Tidak sesuai postingan",
  EXPIRED: "Sudah tidak berlaku",
  CANNOT_USE: "Tidak bisa dipakai di toko",
  WRONG_INFO: "Harga/tanggal/syarat salah",
  OTHER: "Lainnya",
};

function ReportsSection() {
  const toast = useToast();
  const [status, setStatus] = useState<ReportStatus | "">("OPEN");
  const [items, setItems] = useState<AdminReportSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await adminApi.reports({ status, limit: 50 });
      setItems(res.data);
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (selectedId !== null) {
    return (
      <ReportDetailPanel
        reportId={selectedId}
        onBack={() => setSelectedId(null)}
        onResolved={() => {
          setSelectedId(null);
          load();
        }}
      />
    );
  }

  return (
    <section className="stack">
      <div className="admin-toolbar glass">
        <div className="row">
          {(["OPEN", "RESOLVED", ""] as const).map((s) => (
            <button
              key={s || "ALL"}
              type="button"
              className={`chip${status === s ? " active" : ""}`}
              onClick={() => setStatus(s)}
            >
              {s === "OPEN" ? "Baru" : s === "RESOLVED" ? "Selesai" : "Semua"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 200, borderRadius: 22 }} />
      ) : items.length === 0 ? (
        <div className="glass panel empty">
          <p className="muted">Tidak ada laporan di kategori ini.</p>
        </div>
      ) : (
        <div className="admin-table-wrap glass">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Promo</th>
                <th>Alasan</th>
                <th>Pelapor</th>
                <th>Total laporan</th>
                <th>Waktu</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id}>
                  <td>
                    <p className="muted" style={{ fontSize: 12 }}>{r.promo.brand.name}</p>
                    <strong>{r.promo.title}</strong>
                  </td>
                  <td>{REASON_LABEL[r.reason]}</td>
                  <td>{r.user.name}</td>
                  <td>{r.promoReportCount}</td>
                  <td className="muted">{formatDate(r.createdAt, { day: "numeric", month: "short" })}</td>
                  <td>
                    <span className={`badge ${r.status === "OPEN" ? "type-SPECIAL_PRICE" : "type-PERCENT_DISCOUNT"}`}>
                      {r.status === "OPEN" ? "Baru" : "Selesai"}
                    </span>
                  </td>
                  <td>
                    <button type="button" className="btn btn-ghost" onClick={() => setSelectedId(r.id)}>
                      Periksa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ReportDetailPanel({
  reportId,
  onBack,
  onResolved,
}: {
  reportId: number;
  onBack: () => void;
  onResolved: () => void;
}) {
  const toast = useToast();
  const [data, setData] = useState<AdminReportDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [cause, setCause] = useState<ReportCause>("NOT_SYSTEM_ERROR");
  const [action, setAction] = useState<ReportAction>("FIXED");
  const [comment, setComment] = useState("");
  const [includeSimilar, setIncludeSimilar] = useState(true);
  const [patchTitle, setPatchTitle] = useState("");
  const [patchHeadline, setPatchHeadline] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    adminApi
      .reportDetail(reportId)
      .then((d) => {
        setData(d);
        setPatchTitle(d.report.promo.title);
        setPatchHeadline(d.report.promo.headline);
      })
      .catch((e) => toast((e as Error).message, "error"))
      .finally(() => setLoading(false));
  }, [reportId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function solve(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    setSubmitting(true);
    try {
      await adminApi.resolveReport(reportId, {
        cause,
        action: cause === "SYSTEM_ERROR" ? action : "NONE",
        comment: comment.trim(),
        includeSimilar,
        promoPatch:
          cause === "SYSTEM_ERROR" && action === "FIXED"
            ? {
                title: patchTitle.trim() || undefined,
                headline: patchHeadline.trim() || undefined,
              }
            : undefined,
      });
      toast("Laporan diselesaikan dan notifikasi terkirim");
      onResolved();
    } catch (err) {
      toast((err as Error).message, "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || !data) {
    return <div className="skeleton" style={{ height: 260, borderRadius: 22 }} />;
  }

  const { report, otherReports } = data;
  const openSimilarCount = otherReports.filter((r) => r.status === "OPEN").length;

  return (
    <section className="stack">
      <button type="button" className="btn btn-ghost" style={{ justifySelf: "start" }} onClick={onBack}>
        <ChevronLeft size={16} aria-hidden="true" />
        Kembali ke daftar laporan
      </button>

      <div className="glass panel stack">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <p className="muted" style={{ fontSize: 13 }}>{report.promo.brand.name}</p>
            <h2>{report.promo.title}</h2>
          </div>
          <span className={`badge ${report.status === "OPEN" ? "type-SPECIAL_PRICE" : "type-PERCENT_DISCOUNT"}`}>
            {report.status === "OPEN" ? "Baru" : "Selesai"}
          </span>
        </div>

        <p>
          <strong>Alasan:</strong> {REASON_LABEL[report.reason]} — oleh {report.user.name} ({report.user.email})
        </p>
        {report.detail && <p className="muted">Detail: {report.detail}</p>}
        <p className="muted" style={{ fontSize: 13 }}>
          Penyimpan promo: {report.promo._count.savedBy} · Pengikut brand: {report.promo.brand._count.reminders} · Keyakinan AI:{" "}
          {report.promo.aiConfidence != null ? `${report.promo.aiConfidence}%` : "Manual"}
        </p>

        {otherReports.length > 0 && (
          <div className="stack" style={{ marginTop: 8 }}>
            <h3>Laporan lain untuk promo ini ({otherReports.length})</h3>
            <ul className="admin-branch-list">
              {otherReports.map((o) => (
                <li key={o.id}>
                  <span>
                    <strong>{REASON_LABEL[o.reason]}</strong> ({o.user.name}) — {o.status}
                    {o.detail ? `: ${o.detail}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {report.status === "OPEN" ? (
        <form className="glass panel stack" onSubmit={solve}>
          <h3>Selesaikan laporan</h3>
          <div className="admin-form-grid">
            <label className="field">
              <span>Penyebab</span>
              <select className="input" value={cause} onChange={(e) => setCause(e.target.value as ReportCause)}>
                <option value="NOT_SYSTEM_ERROR">Bukan kesalahan sistem</option>
                <option value="SYSTEM_ERROR">Kesalahan sistem</option>
              </select>
            </label>
            {cause === "SYSTEM_ERROR" && (
              <label className="field">
                <span>Tindakan</span>
                <select className="input" value={action} onChange={(e) => setAction(e.target.value as ReportAction)}>
                  <option value="FIXED">Perbaiki data promo (tetap tayang)</option>
                  <option value="REMOVED">Hapus promo (status REMOVED)</option>
                </select>
              </label>
            )}
          </div>

          {cause === "SYSTEM_ERROR" && action === "FIXED" && (
            <div className="admin-form-grid">
              <label className="field">
                <span>Perbaiki judul</span>
                <input className="input" value={patchTitle} onChange={(e) => setPatchTitle(e.target.value)} />
              </label>
              <label className="field">
                <span>Perbaiki headline</span>
                <input className="input" value={patchHeadline} onChange={(e) => setPatchHeadline(e.target.value)} />
              </label>
            </div>
          )}

          <label className="field">
            <span>Komentar untuk pelapor</span>
            <textarea
              className="input"
              rows={3}
              required
              placeholder="Tuliskan penjelasan hasil pengecekan..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </label>

          {openSimilarCount > 0 && (
            <label className="row" style={{ cursor: "pointer" }}>
              <input type="checkbox" checked={includeSimilar} onChange={(e) => setIncludeSimilar(e.target.checked)} />
              <span>Sekaligus selesaikan & kabari {openSimilarCount} pelapor lain untuk promo ini</span>
            </label>
          )}

          <div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Memproses..." : "Solve"}
            </button>
          </div>
        </form>
      ) : (
        <div className="glass panel stack">
          <h3>Hasil penyelesaian</h3>
          <p>
            <strong>Penyebab:</strong> {report.cause} · <strong>Tindakan:</strong> {report.action}
          </p>
          <p>{report.adminComment}</p>
        </div>
      )}
    </section>
  );
}

function ReviewSection({
  brands,
  categories,
  paymentMethods,
}: {
  brands: AdminBrand[];
  categories: Category[];
  paymentMethods: PaymentMethod[];
}) {
  const toast = useToast();
  const [items, setItems] = useState<AdminPromo[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AdminPromo | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await adminApi.reviewQueue({ limit: 50 });
      setItems(res.data);
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function act(promo: AdminPromo, next: "PUBLISHED" | "REMOVED") {
    try {
      await adminApi.updatePromoStatus(promo.id, next);
      setItems((prev) => prev.filter((p) => p.id !== promo.id));
      toast(next === "PUBLISHED" ? "Promo diterbitkan" : "Promo ditolak");
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  return (
    <section className="stack">
      <div>
        <h2>Antrean Tinjauan AI ({items.length})</h2>
        <p className="muted">Draf hasil ekstraksi AI dengan keyakinan di bawah batas atau memiliki kolom yang diragukan.</p>
      </div>

      {editing && (
        <PromoForm
          promo={editing}
          brands={brands}
          categories={categories}
          paymentMethods={paymentMethods}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}

      {loading ? (
        <div className="skeleton" style={{ height: 200, borderRadius: 22 }} />
      ) : items.length === 0 ? (
        <div className="glass panel empty">
          <p className="muted">Antrean Tinjauan AI kosong. Semua promo beres!</p>
        </div>
      ) : (
        <div className="stack">
          {items.map((p) => (
            <article key={p.id} className="glass panel stack">
              <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <p className="muted" style={{ fontSize: 12 }}>{p.brand.name} · {p.category.name}</p>
                  <h3>{p.title}</h3>
                  <p className="muted">{p.headline}</p>
                </div>
                <span className="badge type-SPECIAL_PRICE">
                  Keyakinan AI: {p.aiConfidence ?? 0}%
                </span>
              </div>

              {p.aiIssues.length > 0 && (
                <p className="muted" style={{ fontSize: 13 }}>
                  <strong>Kolom diragukan:</strong> {p.aiIssues.join(", ")}
                </p>
              )}

              <div className="row">
                <button type="button" className="btn btn-primary" onClick={() => act(p, "PUBLISHED")}>
                  <Check size={16} aria-hidden="true" />
                  Terbitkan
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setEditing(p)}>
                  <Pencil size={16} aria-hidden="true" />
                  Edit & simpan draf
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => act(p, "REMOVED")}>
                  <X size={16} aria-hidden="true" />
                  Tolak
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
