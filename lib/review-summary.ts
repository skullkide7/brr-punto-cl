import summaryData from '@/data/reviews-summary.json';
import type { ReviewSummary } from '@/lib/reviews';

const summaries = summaryData as Record<string, ReviewSummary>;

/** Versión para componentes cliente: no incluye el texto de las reseñas en el bundle. */
export function getReviewSummary(handle: string): ReviewSummary | undefined {
  return summaries[handle];
}
