import { Sparkles } from "lucide-react";

/** Penanda sementara untuk halaman yang dibuat di fitur berikutnya (lihat BACKLOG.md). */
export function ComingSoon({ title }: { title: string }) {
  return (
    <section className="container page">
      <div className="glass panel empty">
        <Sparkles size={28} aria-hidden="true" />
        <h1>{title}</h1>
        <p className="muted">Halaman ini sedang dibuat.</p>
      </div>
    </section>
  );
}
