const STAR_PATH =
  'M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96L12 2.5z';

/**
 * Estrellas + número de reseñas entre paréntesis.
 * Solo se muestra cuando hay reseñas reales (count > 0).
 */
export default function StarRating({
  rating,
  count,
  size = 'md',
}: {
  rating?: number;
  count?: number;
  size?: 'md' | 'lg';
}) {
  if (!count || count <= 0 || rating === undefined) return null;

  const value = Math.max(0, Math.min(5, rating));
  const star = size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';
  const text = size === 'lg' ? 'text-lg' : 'text-base';

  return (
    <div className="flex items-center gap-2" aria-label={`${value.toFixed(1)} de 5 estrellas, ${count} reseñas`}>
      <div className="flex gap-0.5" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => {
          const fill = Math.max(0, Math.min(1, value - i)) * 100;
          return (
            <span key={i} className={`relative ${star}`}>
              <svg viewBox="0 0 24 24" className={`absolute inset-0 ${star} fill-tan/50`}>
                <path d={STAR_PATH} />
              </svg>
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill}%` }}>
                <svg viewBox="0 0 24 24" className={`${star} fill-foreground`}>
                  <path d={STAR_PATH} />
                </svg>
              </span>
            </span>
          );
        })}
      </div>
      <span className={`${text} opacity-80`} aria-hidden="true">({count})</span>
    </div>
  );
}
