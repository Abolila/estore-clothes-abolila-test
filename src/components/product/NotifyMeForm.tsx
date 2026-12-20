'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

interface NotifyMeFormProps {
  productId: string;
  size: string;
  color?: string | null;
  locale: string;
}

export default function NotifyMeForm({ productId, size, color, locale }: NotifyMeFormProps) {
  const t = useTranslations('product');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('saving');
    setError('');
    try {
      const res = await fetch('/api/store/stock-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, size, color: color || undefined, phone, locale }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus('error');
        setError(data.error || t('notifyError'));
        return;
      }
      setStatus('done');
    } catch {
      setStatus('error');
      setError(t('notifyError'));
    }
  }

  if (status === 'done') {
    return (
      <p className="text-sm text-gray-700" role="status">
        {t('notifySaved')}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-primary-200 p-4">
      <p className="text-sm font-medium">{t('notifyTitle', { size })}</p>
      <p className="text-sm text-primary-600">{t('notifyHint')}</p>
      <label className="block text-sm">
        <span className="mb-1 block">{t('notifyPhone')}</span>
        <input
          type="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder={t('notifyPhonePlaceholder')}
          className="w-full rounded-lg border border-primary-300 px-3 py-2"
          autoComplete="tel"
        />
      </label>
      {error && <p className="text-sm text-gray-800">{error}</p>}
      <button
        type="submit"
        disabled={status === 'saving'}
        className="w-full rounded-lg bg-black py-3 text-sm font-medium text-white hover:bg-primary-800 disabled:bg-primary-300"
      >
        {status === 'saving' ? t('notifySaving') : t('notifySubmit')}
      </button>
    </form>
  );
}
