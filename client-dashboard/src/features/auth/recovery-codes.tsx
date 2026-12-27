'use client';

import { useState } from 'react';

interface RecoveryCodesProps {
  codes: string[];
  onDone?: () => void;
  doneLabel?: string;
}

export default function RecoveryCodes({
  codes,
  onDone,
  doneLabel = 'I have saved these codes',
}: RecoveryCodesProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');

  const handleCopy = async () => {
    setCopied(false);
    setCopyError('');
    try {
      await navigator.clipboard.writeText(codes.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError('Could not copy automatically. Select the codes and copy them manually.');
    }
  };

  const handleDownload = () => {
    const content = [
      'OAK IT Solutions — Two-factor authentication recovery codes',
      'Each code can be used once. Store them somewhere safe and offline.',
      '',
      ...codes,
      '',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'oak-it-recovery-codes.txt';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
      <div className="space-y-1">
        <h3 className="font-semibold">Save your recovery codes</h3>
        <p className="text-sm text-muted-foreground">
          These 10 single-use recovery codes are shown only once. Download or copy them now and
          keep them somewhere safe.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-md border bg-background p-3 font-mono text-sm sm:grid-cols-2">
        {codes.map((code) => (
          <code key={code} className="select-all">
            {code}
          </code>
        ))}
      </div>

      {copyError && <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{copyError}</div>}
      {copied && <div className="rounded-md bg-green-500/10 p-3 text-sm text-green-400">Recovery codes copied.</div>}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="flex h-9 items-center justify-center rounded-md border px-3 text-sm font-medium hover:bg-secondary disabled:opacity-50"
        >
          Copy codes
        </button>
        <button
          type="button"
          onClick={handleDownload}
          className="flex h-9 items-center justify-center rounded-md border px-3 text-sm font-medium hover:bg-secondary disabled:opacity-50"
        >
          Download .txt
        </button>
        {onDone && (
          <button
            type="button"
            onClick={onDone}
            className="flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            {doneLabel}
          </button>
        )}
      </div>
    </div>
  );
}
