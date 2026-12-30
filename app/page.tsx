import Hero from '@/components/Hero';
import Marquee from '@/components/Marquee';
import ProductCard from '@/components/ProductCard';
import EditorialSection from '@/components/EditorialSection';
import VideoGallery from '@/components/VideoGallery';
import { allProducts, getProductByHandle } from '@/lib/products';
import Link from 'next/link';

export default function HomePage() {
  const bentonita = getProductByHandle(
    'arena-sanitaria-natural-brr-de-bentonita-6-kg-ligera-aglomerante-y-sin-fragancia'
  )!;
  const premium = getProductByHandle(
    'arena-sanitaria-premium-brr-con-carbon-activado-6-kg-bentonita-control-de-olores-y-ultra-bajo-polvo'
  )!;
  const tofu = getProductByHandle(
    'arena-sanitaria-natural-brr-de-tofu-y-cassava-6-kg-premium-sostenible-y-premezclada'
  )!;

  return (
    <>
      <Hero />
      <Marquee />

      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-10 flex items-end justify-between">
          <h2 className="text-3xl font-black">Productos destacados</h2>
          <Link href="/collections" className="text-sm font-bold underline">
            Ver todo
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {allProducts.map((p) => (
            <ProductCard key={p.handle} product={p} />
          ))}
        </div>
      </section>

      <EditorialSection
        image={bentonita.image}
        caption="Bentonita"
        heading="Simplicidad natural que tu gato amará"
        text="100% bentonita natural, ligera y de aglomeración instantánea: grumos firmes que se retiran solos, dejando el resto del arenero intacto. Sin fragancias ni químicos añadidos — solo el cuidado simple y natural que tu gato merece, día a día."
        buttonLabel="Comprar Bentonita"
        productHandle={bentonita.handle}
        mediaPosition="left"
        background="#DCC2A0"
        textColor="#3A5238"
      />

      <EditorialSection
        image={premium.image}
        caption="Premium"
        heading="La experiencia premium para el hogar más exigente"
        text="Con carbón activado para un control de olores realmente efectivo y una aglomeración resistente que no se deshace, Premium mantiene tu casa fresca por más tiempo. Ultra bajo polvo, sin perfume y de rendimiento equilibrado: el máximo nivel de cuidado, en cada detalle."
        buttonLabel="Comprar Premium"
        productHandle={premium.handle}
        mediaPosition="right"
        background="#A0C0DC"
        textColor="#3A5238"
      />

      <EditorialSection
        image={tofu.image}
        caption="Tofu y Cassava"
        heading="Nuestro producto ultra premium que cuida a tu gato, su salud, tu salud y al planeta"
        text="Elaborada con tofu y cassava, se aglomera al instante y es 100% libre de olores y de polvo: un ambiente limpio, sin rastro. No se adhiere a la bandeja, así que cada cambio es rápido y sin complicaciones — calidad premium, de origen vegetal y sostenible."
        buttonLabel="Comprar Tofu"
        productHandle={tofu.handle}
        mediaPosition="left"
        background="#6D8B6A"
        textColor="#FAF4EC"
      />

      <section className="bg-foreground px-6 py-16 text-center text-background">
        <h2 className="text-3xl font-black">Detalles que lo hacen ronronear</h2>
        <p className="mx-auto mt-3 max-w-md">
          Natural, eficiente y sostenible — para un hogar más limpio y un planeta más verde.
        </p>
        <Link href="/collections" className="btn mt-6 inline-flex bg-background text-foreground">
          Comprar ahora
        </Link>
      </section>

      <VideoGallery />
    </>
  );
}
