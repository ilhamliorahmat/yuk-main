// Standard <a> prevents Next.js 15 static export from falling back to /index.txt on MPA navigation
/* eslint-disable @next/next/no-html-link-for-pages */
export default function NotFound() {
  return (
    <main className="min-h-screen ym-kawung-bg bg-ym-bg text-ym-ink flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-ym-surface border border-ym-border/45 rounded-2xl p-6 text-center space-y-4">
        <p className="text-xs font-mono-tabular text-ym-rose font-semibold">404</p>
        <h1 className="font-display text-xl font-bold text-ym-ink">Halaman Tidak Ditemukan</h1>
        <p className="text-sm text-ym-secondary">
          Tautan yang kamu buka tidak tersedia atau ruang permainan sudah ditutup.
        </p>
        <a
          href="/"
          className="inline-flex items-center justify-center w-full min-h-[44px] rounded-xl bg-ym-cta hover:bg-ym-cta-hover text-ym-cta-ink text-sm font-semibold transition-colors cursor-pointer"
        >
          Kembali ke Beranda Yuk Main
        </a>
      </div>
    </main>
  );
}
