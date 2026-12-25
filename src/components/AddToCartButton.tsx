'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { addServiceToCartStorage, dispatchFlyToCart } from '@/lib/cart';

interface AddToCartButtonProps {
  serviceId: string;
  title: string;
  price?: number;
  imageUrl?: string | null;
  icon?: string;
  className?: string;
  addedLabel?: string;
  children: ReactNode;
}

/**
 * Reusable Add-to-Cart trigger for Home / Pricing pages:
 * immediately persists to localStorage (zero data loss) while launching a smooth
 * parabolic fly-to-cart animation into the header cart & morphing briefly into a checkmark.
 */
export function AddToCartButton({
  serviceId,
  title,
  price,
  imageUrl,
  icon = 'add_shopping_cart',
  className = '',
  addedLabel = 'Masuk Keranjang',
  children,
}: AddToCartButtonProps) {
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    // Persist immediately (silent so the header count visually pops right at impact!)
    addServiceToCartStorage(serviceId, 1, false);

    dispatchFlyToCart({
      serviceId,
      title,
      price,
      imageUrl,
      icon,
      sourceEl: e.currentTarget,
      preferTarget: 'header',
    });

    setJustAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setJustAdded(false);
    }, 1150);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`${className} ${justAdded ? 'cart-btn-confirmed' : ''}`}
    >
      {justAdded ? (
        <>
          <span
            className="material-symbols-outlined text-title-md animate-badge-pop"
            aria-hidden="true"
          >
            check_circle
          </span>
          <span>{addedLabel}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
