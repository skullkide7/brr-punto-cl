const STAR_PATH =
  'M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96L12 2.5z';

/**
 * Estrellas + número de reseñas entre paréntesis.
 * Las estrellas se muestran siempre (5 por defecto); el número entre
 * paréntesis solo cuando el producto tiene reviewCount definido.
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
  const value = Math.max(0, Math.min(5, rating ?? 5));
  const hasCount = !!count && count > 0;
  const star = size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';
  const text = size === 'lg' ? 'text-lg' : 'text-base';

  return (
    <div
      className="flex items-center gap-2"
      aria-label={hasCount ? `${value.toFixed(1)} de 5 estrellas, ${count} reseñas` : undefined}
      aria-hidden={hasCount ? undefined : true}
    >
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
      {hasCount && (
        <span className={`${text} opacity-80`} aria-hidden="true">
          ({count})
        </span>
      )}
    </div>
  );
}
