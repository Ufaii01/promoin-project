import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <section className="container page">
      <div className="glass panel empty">
        <h1>Halaman tidak ditemukan</h1>
        <p className="muted">Alamat yang kamu buka tidak ada.</p>
        <Link to="/" className="btn btn-primary">
          Kembali ke beranda
        </Link>
      </div>
    </section>
  );
}
