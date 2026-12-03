import reviewsData from '@/data/reviews.json';
import summaryData from '@/data/reviews-summary.json';

export type Review = {
  handle: string;
  name: string;
  rating: number;
  comment: string;
  /** Fecha ISO (YYYY-MM-DD) */
  date: string;
};

export type ReviewSummary = { count: number; rating: number };

const summaries = summaryData as Record<string, ReviewSummary>;

/** Resumen liviano (cantidad + promedio); se puede usar en componentes cliente. */
export function getReviewSummary(handle: string): ReviewSummary | undefined {
  return summaries[handle];
}

/** Reseñas completas de un producto, más recientes primero. Usar solo en el servidor. */
export function getReviews(handle: string): Review[] {
  return (reviewsData as Review[]).filter((r) => r.handle === handle);
}
