// Standard <a> prevents Next.js 15 static export from falling back to /index.txt on MPA navigation
/* eslint-disable @next/next/no-html-link-for-pages */
export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#F5EDF0] text-[#3D2C2E] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-[#D1CCDC] border border-[#886F68]/45 rounded-2xl p-6 text-center space-y-4">
        <p className="text-xs font-mono-tabular text-[#9F1239] font-semibold">404</p>
        <h1 className="font-display text-xl font-bold text-[#3D2C2E]">Halaman Tidak Ditemukan</h1>
        <p className="text-sm text-[#424C55]">
          Tautan yang kamu buka tidak tersedia atau ruang permainan sudah ditutup.
        </p>
        <a
          href="/"
          className="inline-flex items-center justify-center w-full min-h-[44px] rounded-xl bg-[#3D2C2E] hover:bg-[#424C55] text-[#F5EDF0] text-sm font-semibold transition-colors cursor-pointer"
        >
          Kembali ke Beranda Yuk Main
        </a>
      </div>
    </main>
  );
}
