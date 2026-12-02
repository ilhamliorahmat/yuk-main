import type { Metadata } from 'next';
import { ApkDownloadView } from '@/components/download/ApkDownloadView';

export const metadata: Metadata = {
  title: 'Unduh Yuk Main Host APK | Yuk Main',
  description:
    'Unduh yuk-main.apk untuk menjadikan satu HP Android sebagai server Wi-Fi lokal Yuk Main tanpa internet. Pemain lain tetap bergabung lewat browser HP.',
};

export default function DownloadPage() {
  return <ApkDownloadView />;
}
