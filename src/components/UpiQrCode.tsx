import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

/** A real, scannable UPI QR code for the given upi:// payment link. */
export function UpiQrCode({ uri, label }: { uri: string; label: string }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(uri, { margin: 1, width: 240, errorCorrectionLevel: 'M' })
      .then((url) => !cancelled && setDataUrl(url))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [uri]);

  if (failed) {
    return <p className="text-xs text-[#9A3412]">Could not draw the QR code. Use the UPI ID below.</p>;
  }
  return (
    <div className="flex h-44 w-44 items-center justify-center border border-[#E5E0D8] bg-white p-2">
      {dataUrl ? (
        <img src={dataUrl} alt={label} width={160} height={160} className="h-40 w-40" />
      ) : (
        <span className="text-xs text-[#5C564E]">Generating QR…</span>
      )}
    </div>
  );
}
