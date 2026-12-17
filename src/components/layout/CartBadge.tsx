'use client';

import { useEffect, useState } from 'react';
import { cartItemCount } from '@/lib/cart';

export default function CartBadge() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sync = () => setCount(cartItemCount());
    sync();
    window.addEventListener('abolila-cart-updated', sync);
    return () => window.removeEventListener('abolila-cart-updated', sync);
  }, []);

  if (count === 0) return null;

  return (
    <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 bg-black text-white text-xs flex items-center justify-center rounded-full">
      {count > 99 ? '99+' : count}
    </span>
  );
}