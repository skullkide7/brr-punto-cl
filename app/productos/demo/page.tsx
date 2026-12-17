import type { Metadata } from 'next';
import ProductPage from '@/app/products/[handle]/page';
import { DEMO_PRODUCT } from '@/lib/products';

export const metadata: Metadata = {
  title: 'Producto de prueba',
  robots: { index: false, follow: false },
};

/** Producto de prueba a $1, oculto: solo accesible en /productos/demo. */
export default function DemoProductPage() {
  return <ProductPage params={{ handle: DEMO_PRODUCT.handle }} />;
}
