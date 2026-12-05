'use client';

import React, { Suspense } from 'react';
import dynamic from 'next/dynamic';

const YukMainAppContentDynamic = dynamic(
  () =>
    import('@/components/hub/YukMainAppContent').then(
      (mod) => mod.YukMainAppContent,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-[#F5EDF0] text-[#424C55] flex items-center justify-center p-6 text-sm font-medium">
        Menyiapkan Yuk Main...
      </div>
    ),
  },
);

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F5EDF0] text-[#424C55] flex items-center justify-center p-6 text-sm font-medium">
          Menyiapkan Yuk Main...
        </div>
      }
    >
      <YukMainAppContentDynamic />
    </Suspense>
  );
}
