import { Suspense } from 'react';
import BenchQrCapture from '@/components/BenchQrCapture';

export const metadata = {
  title: 'Bench QR Capture — Lab Notebook',
  description: 'Upload raw instrument files and quick bench notes directly into Today’s Note via instrument QR sticker.'
};

async function QrDynamicBody({ params }) {
  const { instrumentId } = await params;
  return <BenchQrCapture instrumentId={decodeURIComponent(instrumentId)} />;
}

export default function QrInstrumentPage({ params }) {
  return (
    <Suspense fallback={<div className="wrap">Loading bench QR capture…</div>}>
      <QrDynamicBody params={params} />
    </Suspense>
  );
}
