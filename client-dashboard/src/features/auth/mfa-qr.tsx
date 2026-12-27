'use client';

import { useMemo } from 'react';
import createQrCode from 'qrcode-generator';

interface MfaQrProps {
  value: string;
  label?: string;
  className?: string;
}

/**
 * Renders an otpauth:// provisioning URI as a local SVG QR code. No external
 * image service is contacted and the URI never leaves the browser.
 */
export default function MfaQr({ value, label = 'QR code for authenticator app setup', className }: MfaQrProps) {
  const qr = useMemo(() => {
    try {
      const generator = createQrCode(0, 'M');
      generator.addData(value, 'Byte');
      generator.make();
      const count = generator.getModuleCount();
      const margin = 4;
      const size = count + margin * 2;
      let path = '';
      for (let row = 0; row < count; row += 1) {
        for (let col = 0; col < count; col += 1) {
          if (generator.isDark(row, col)) {
            path += `M${col + margin} ${row + margin}h1v1h-1z`;
          }
        }
      }
      return { path, size };
    } catch {
      return null;
    }
  }, [value]);

  if (!qr) {
    return (
      <p className="text-sm text-muted-foreground">
        The QR code could not be generated. Use the manual secret below instead.
      </p>
    );
  }

  return (
    <svg
      viewBox={`0 0 ${qr.size} ${qr.size}`}
      role="img"
      aria-label={label}
      className={className ?? 'h-56 w-56 rounded-md bg-white p-2'}
      shapeRendering="crispEdges"
    >
      <rect width={qr.size} height={qr.size} fill="#ffffff" />
      <path d={qr.path} fill="#000000" />
    </svg>
  );
}
