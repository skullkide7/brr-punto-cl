import { Product, getCompareAtPrice } from '@/lib/products';
import { formatCLP } from '@/lib/format';

const SIZES = {
  sm: { final: 'text-sm', compare: 'text-xs' },
  md: { final: 'text-xl', compare: 'text-base' },
  lg: { final: 'text-2xl', compare: 'text-lg' },
} as const;

/** Precio final destacado y, al lado, el precio anterior tachado. Siempre con IVA incluido. */
export default function PriceTag({ product, size = 'md' }: { product: Product; size?: keyof typeof SIZES }) {
  const compareAt = getCompareAtPrice(product);
  const s = SIZES[size];

  return (
    <div className="flex flex-col gap-0.5">
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className={`${s.final} font-black text-sale`}>{formatCLP(product.price)}</span>
        {compareAt > product.price && (
          <span className={`${s.compare} font-semibold text-black line-through`}>
            <span className="sr-only">Precio anterior: </span>
            {formatCLP(compareAt)}
          </span>
        )}
      </p>
      <span className="text-xs opacity-60">IVA incluido</span>
    </div>
  );
}
