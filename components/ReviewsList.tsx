'use client';

import { useState } from 'react';
import type { Review } from '@/lib/reviews';
import StarRating from '@/components/StarRating';

const PAGE_SIZE = 6;

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(`${iso}T12:00:00`)
  );
}

export default function ReviewsList({ reviews, rating }: { reviews: Review[]; rating: number }) {
  const [visible, setVisible] = useState(PAGE_SIZE);
  if (reviews.length === 0) return null;

  return (
    <section id="resenas" className="mx-auto max-w-7xl px-6 pb-20">
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <h2 className="text-2xl font-black">Opiniones de clientes</h2>
        <StarRating rating={rating} count={reviews.length} />
      </div>
      <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {reviews.slice(0, visible).map((r, i) => (
          <li key={`${r.date}-${r.name}-${i}`} className="flex flex-col gap-3 rounded-card border-2 border-tan p-6">
            <StarRating rating={r.rating} />
            <p className="leading-relaxed">{r.comment}</p>
            <p className="mt-auto text-sm opacity-60">
              <span className="font-bold">{r.name}</span> · {formatDate(r.date)}
            </p>
          </li>
        ))}
      </ul>
      {visible < reviews.length && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => setVisible((v) => v + PAGE_SIZE * 2)}
            className="rounded-full border border-foreground/30 px-8 py-3 text-sm font-bold transition-colors hover:bg-foreground hover:text-background"
          >
            Ver más opiniones ({reviews.length - visible})
          </button>
        </div>
      )}
    </section>
  );
}
