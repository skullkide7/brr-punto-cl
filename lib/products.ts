export const LOGO_URL =
  '/images/brr-logo.png';

export type Product = {
  handle: string;
  /** Código interno que se muestra en el reporte de ventas. Se puede cambiar: las ventas antiguas toman el nuevo. */
  sku: string;
  title: string;
  descriptionHtml: string;
  price: number;
  /** Precio anterior (tachado) fijado a mano. Si no se indica, se calcula con COMPARE_AT_MARKUP. */
  compareAtPrice?: number;
  image: string;
};

/** Porcentaje sobre el precio final que se muestra como precio anterior (tachado), cuando no hay un valor fijado a mano. */
export const COMPARE_AT_MARKUP = 0.1;

/** Precio anterior (tachado): el fijado a mano, o si no, precio final + 10%. */
export function getCompareAtPrice(product: Product): number {
  return product.compareAtPrice ?? Math.round(product.price * (1 + COMPARE_AT_MARKUP));
}

export type Collection = {
  handle: string;
  title: string;
  description: string;
  caption: string;
  products: Product[];
};

export const collections: Collection[] = [
  {
    handle: 'escenciales-para-tu-gato',
    title: 'Escenciales para tu gato',
    caption: '6 kg',
    description: '',
    products: [
      {
        handle: 'arena-sanitaria-natural-brr-de-bentonita-6-kg-ligera-aglomerante-y-sin-fragancia',
        sku: 'BRR-BENT-06',
        title: '6kg Arena Bentonita BRR',
        descriptionHtml:
          '<p dir="ltr"><strong>Ligera, natural y fácil de limpiar. Cuida a tu gato y al planeta.</strong></p>\n<p dir="ltr">La arena sanitaria Brr está hecha con bentonita natural, un mineral muy valorado por su capacidad de absorber y aglomerar. Su fórmula natural, con ingredientes seleccionados, es una opción práctica y sencilla para el día a día con tu gato.</p>\n<p dir="ltr"><strong>Por qué elegir Brr</strong></p>\n<ul dir="ltr">\n<li>🌿 <strong>Bentonita natural:</strong> fórmula natural, sin complicaciones.</li>\n<li>💧 <strong>Buena absorción:</strong> retiene la humedad de forma eficaz.</li>\n<li>🧺 <strong>Buena aglomeración:</strong> forma grumos que se retiran fácilmente.</li>\n<li>🔹 <strong>Gránulos de forma única:</strong> diseñados para un buen desempeño en la bandeja.</li>\n<li>🧹 <strong>Fácil de limpiar:</strong> mantiene la bandeja ordenada con menos esfuerzo.</li>\n<li>🌸 <strong>Sin fragancia:</strong> sin aromas artificiales, ideal para gatos sensibles a los olores fuertes.</li>\n<li>🪶 <strong>Ligera:</strong> más cómoda de transportar y de manejar.</li>\n</ul>\n<p dir="ltr"><strong>Natural, práctica y pensada para el cuidado de tu gato.</strong> Detalles que lo hacen ronronear.</p>\n<p dir="ltr"><strong>Detalles del producto</strong></p>\n<ul dir="ltr">\n<li>Formato: bolsa de 6 kg con asa</li>\n<li>Tipo: arena sanitaria natural aglomerante</li>\n<li>Base: bentonita</li>\n</ul>',
        price: 5990,
        image:
          '/images/productos/brr-bent-6kg.png',
      },
      {
        handle: 'arena-sanitaria-premium-brr-con-carbon-activado-6-kg-bentonita-control-de-olores-y-ultra-bajo-polvo',
        sku: 'BRR-CARB-06',
        title: '6kg Arena Premium Carbon Activado BRR',
        descriptionHtml:
          '<p dir="ltr"><strong>Alta absorción, máximo rendimiento. Mantiene el arenero limpio por más tiempo.</strong></p>\n<p dir="ltr">La arena premium Brr combina bentonita con carbón activado para ofrecer un control de olores efectivo y una aglomeración resistente. Su fórmula natural, con ingredientes seleccionados, está pensada para quienes quieren una arena de alto desempeño, cómoda para el gato y práctica para el día a día.</p>\n<p dir="ltr"><strong>Por qué elegir Brr Premium</strong></p>\n<ul dir="ltr">\n<li>🖤 <strong>Con carbón activado:</strong> ayuda a neutralizar los olores en la bandeja.</li>\n<li>🧺 <strong>Aglomeración resistente:</strong> forma grumos firmes y fáciles de retirar.</li>\n<li>☁️ <strong>Ultra bajo polvo:</strong> más limpieza en el ambiente y más comodidad al usarla.</li>\n<li>🌬️ <strong>Control de olores efectivo:</strong> mantiene el espacio fresco por más tiempo.</li>\n<li>⚖️ <strong>Rendimiento equilibrado:</strong> buen desempeño en el uso diario.</li>\n<li>🌿 <strong>Sin perfume:</strong> sin aromas artificiales, ideal para gatos sensibles a los olores fuertes.</li>\n<li>⭐ <strong>Calidad premium:</strong> detalles que hacen ronronear.</li>\n</ul>\n<p dir="ltr"><strong>Natural y de alto rendimiento.</strong> Una arena pensada para cuidar a tu gato y mantener tu hogar más limpio.</p>\n<p dir="ltr"><strong>Detalles del producto</strong></p>\n<ul dir="ltr">\n<li>Formato: bolsa de 6 kg con asa</li>\n<li>Tipo: arena sanitaria premium aglomerante</li>\n<li>Base: bentonita con carbón activado</li>\n</ul>',
        price: 7490,
        image:
          '/images/productos/brr-bent-premium-6kg.png',
      },
      {
        handle: 'arena-sanitaria-natural-brr-de-tofu-y-cassava-6-kg-premium-sostenible-y-premezclada',
        sku: 'BRR-TOFU-06',
        title: '6kg Arena de Tofu y Cassava Ultra Premium BRR',
        descriptionHtml:
          '<p dir="ltr"><strong>Cuida a tu gato y al planeta con la misma arena.</strong></p>\n<p dir="ltr">La arena sanitaria Brr combina tofu y cassava (yuca) en una mezcla vegetal premezclada, pensada para quienes buscan un producto natural, eficiente y sostenible. Su fórmula natural, con ingredientes seleccionados, ofrece un hogar más limpio y un planeta más verde.</p>\n<p dir="ltr"><strong>Por qué elegir Brr</strong></p>\n<ul dir="ltr">\n<li>🌿 <strong>Mezcla vegetal de tofu + cassava:</strong> fórmula natural, sin complicaciones.</li>\n<li>🧺 <strong>Aglomeración superior:</strong> forma grumos firmes que facilitan la limpieza de la bandeja.</li>\n<li>🌬️ <strong>Control de olores:</strong> mantiene el ambiente más fresco.</li>\n<li>☁️ <strong>Bajo polvo:</strong> más cómoda para tu gato y para ti.</li>\n<li>🐾 <strong>Bajo arrastre:</strong> menos granos fuera de la bandeja.</li>\n<li>✨ <strong>No se adhiere a la bandeja:</strong> se limpia más fácil.</li>\n<li>⭐ <strong>Calidad premium:</strong> detalles que hacen ronronear.</li>\n</ul>\n<p dir="ltr"><strong>Natural, eficiente y sostenible.</strong> Una alternativa vegetal a las arenas tradicionales, para un hogar más limpio y un planeta más verde.</p>\n<p dir="ltr"><strong>Detalles del producto</strong></p>\n<ul dir="ltr">\n<li>Formato: bolsa de 6 kg con asa</li>\n<li>Tipo: arena sanitaria premium para gatos</li>\n<li>Presentación: premezclada</li>\n</ul>',
        price: 11990,
        image:
          '/images/productos/brr-tofu-6kg.png',
      },
    ],
  },
  {
    handle: 'pack-2',
    title: 'Pack 2',
    caption: '12 kg',
    description: 'Ahorra con descuentos por pack',
    products: [
      {
        handle: 'arena-sanitaria-natural-brr-de-bentonita-12-kg-ligera-aglomerante-y-sin-fragancia',
        sku: 'BRR-BENT-12',
        title: '12kg Arena Bentonita BRR',
        descriptionHtml:
          '<p dir="ltr"><strong>Ligera, natural y fácil de limpiar. Cuida a tu gato y al planeta.</strong></p>\n<p dir="ltr">La arena sanitaria Brr está hecha con bentonita natural, un mineral muy valorado por su capacidad de absorber y aglomerar. Su fórmula natural, con ingredientes seleccionados, es una opción práctica y sencilla para el día a día con tu gato.</p>\n<p dir="ltr"><strong>Por qué elegir Brr</strong></p>\n<ul dir="ltr">\n<li>🌿 <strong>Bentonita natural:</strong> fórmula natural, sin complicaciones.</li>\n<li>💧 <strong>Buena absorción:</strong> retiene la humedad de forma eficaz.</li>\n<li>🧺 <strong>Buena aglomeración:</strong> forma grumos que se retiran fácilmente.</li>\n<li>🔹 <strong>Gránulos de forma única:</strong> diseñados para un buen desempeño en la bandeja.</li>\n<li>🧹 <strong>Fácil de limpiar:</strong> mantiene la bandeja ordenada con menos esfuerzo.</li>\n<li>🌸 <strong>Sin fragancia:</strong> sin aromas artificiales, ideal para gatos sensibles a los olores fuertes.</li>\n<li>🪶 <strong>Ligera:</strong> más cómoda de transportar y de manejar.</li>\n</ul>\n<p dir="ltr"><strong>Natural, práctica y pensada para el cuidado de tu gato.</strong> Detalles que lo hacen ronronear.</p>\n<p dir="ltr"><strong>Detalles del producto</strong></p>\n<ul dir="ltr">\n<li>Formato: 2 x bolsa de 6 kg con asa</li>\n<li>Tipo: arena sanitaria natural aglomerante</li>\n<li>Base: bentonita</li>\n</ul>',
        price: 11180,
        compareAtPrice: 13178,
        image: '/images/productos/BENT2.png',
      },
      {
        handle: 'arena-sanitaria-premium-brr-con-carbon-activado-12-kg-bentonita-control-de-olores-y-ultra-bajo-polvo',
        sku: 'BRR-CARB-12',
        title: '12kg Arena Premium Carbon Activado BRR',
        descriptionHtml:
          '<p dir="ltr"><strong>Alta absorción, máximo rendimiento. Mantiene el arenero limpio por más tiempo.</strong></p>\n<p dir="ltr">La arena premium Brr combina bentonita con carbón activado para ofrecer un control de olores efectivo y una aglomeración resistente. Su fórmula natural, con ingredientes seleccionados, está pensada para quienes quieren una arena de alto desempeño, cómoda para el gato y práctica para el día a día.</p>\n<p dir="ltr"><strong>Por qué elegir Brr Premium</strong></p>\n<ul dir="ltr">\n<li>🖤 <strong>Con carbón activado:</strong> ayuda a neutralizar los olores en la bandeja.</li>\n<li>🧺 <strong>Aglomeración resistente:</strong> forma grumos firmes y fáciles de retirar.</li>\n<li>☁️ <strong>Ultra bajo polvo:</strong> más limpieza en el ambiente y más comodidad al usarla.</li>\n<li>🌬️ <strong>Control de olores efectivo:</strong> mantiene el espacio fresco por más tiempo.</li>\n<li>⚖️ <strong>Rendimiento equilibrado:</strong> buen desempeño en el uso diario.</li>\n<li>🌿 <strong>Sin perfume:</strong> sin aromas artificiales, ideal para gatos sensibles a los olores fuertes.</li>\n<li>⭐ <strong>Calidad premium:</strong> detalles que hacen ronronear.</li>\n</ul>\n<p dir="ltr"><strong>Natural y de alto rendimiento.</strong> Una arena pensada para cuidar a tu gato y mantener tu hogar más limpio.</p>\n<p dir="ltr"><strong>Detalles del producto</strong></p>\n<ul dir="ltr">\n<li>Formato: 2 x bolsa de 6 kg con asa</li>\n<li>Tipo: arena sanitaria premium aglomerante</li>\n<li>Base: bentonita con carbón activado</li>\n</ul>',
        price: 13980,
        compareAtPrice: 16478,
        image: '/images/productos/BENTPREMIUM2.png',
      },
      {
        handle: 'arena-sanitaria-natural-brr-de-tofu-y-cassava-12-kg-premium-sostenible-y-premezclada',
        sku: 'BRR-TOFU-12',
        title: '12kg Arena de Tofu y Cassava Ultra Premium BRR',
        descriptionHtml:
          '<p dir="ltr"><strong>Cuida a tu gato y al planeta con la misma arena.</strong></p>\n<p dir="ltr">La arena sanitaria Brr combina tofu y cassava (yuca) en una mezcla vegetal premezclada, pensada para quienes buscan un producto natural, eficiente y sostenible. Su fórmula natural, con ingredientes seleccionados, ofrece un hogar más limpio y un planeta más verde.</p>\n<p dir="ltr"><strong>Por qué elegir Brr</strong></p>\n<ul dir="ltr">\n<li>🌿 <strong>Mezcla vegetal de tofu + cassava:</strong> fórmula natural, sin complicaciones.</li>\n<li>🧺 <strong>Aglomeración superior:</strong> forma grumos firmes que facilitan la limpieza de la bandeja.</li>\n<li>🌬️ <strong>Control de olores:</strong> mantiene el ambiente más fresco.</li>\n<li>☁️ <strong>Bajo polvo:</strong> más cómoda para tu gato y para ti.</li>\n<li>🐾 <strong>Bajo arrastre:</strong> menos granos fuera de la bandeja.</li>\n<li>✨ <strong>No se adhiere a la bandeja:</strong> se limpia más fácil.</li>\n<li>⭐ <strong>Calidad premium:</strong> detalles que hacen ronronear.</li>\n</ul>\n<p dir="ltr"><strong>Natural, eficiente y sostenible.</strong> Una alternativa vegetal a las arenas tradicionales, para un hogar más limpio y un planeta más verde.</p>\n<p dir="ltr"><strong>Detalles del producto</strong></p>\n<ul dir="ltr">\n<li>Formato: 2x bolsa de 6 kg con asa</li>\n<li>Tipo: arena sanitaria premium para gatos</li>\n<li>Presentación: premezclada</li>\n</ul>',
        price: 21980,
        compareAtPrice: 26378,
        image: '/images/productos/Disenosintitulo_8.png',
      },
    ],
  },
  {
    handle: 'despreocupate-3pack',
    title: 'Despreocupate 3pack',
    caption: '18 kg',
    description: 'Deja de pensar en comprar arena todos los meses, y ahorra con el tri pack BRR',
    products: [
      {
        handle: 'arena-sanitaria-natural-brr-de-bentonita-18-kg-ligera-aglomerante-y-sin-fragancia',
        sku: 'BRR-BENT-18',
        title: '18kg Arena Bentonita BRR',
        descriptionHtml:
          '<p dir="ltr"><strong>Ligera, natural y fácil de limpiar. Cuida a tu gato y al planeta.</strong></p>\n<p dir="ltr">La arena sanitaria Brr está hecha con bentonita natural, un mineral muy valorado por su capacidad de absorber y aglomerar. Su fórmula natural, con ingredientes seleccionados, es una opción práctica y sencilla para el día a día con tu gato.</p>\n<p dir="ltr"><strong>Por qué elegir Brr</strong></p>\n<ul dir="ltr">\n<li>🌿 <strong>Bentonita natural:</strong> fórmula natural, sin complicaciones.</li>\n<li>💧 <strong>Buena absorción:</strong> retiene la humedad de forma eficaz.</li>\n<li>🧺 <strong>Buena aglomeración:</strong> forma grumos que se retiran fácilmente.</li>\n<li>🔹 <strong>Gránulos de forma única:</strong> diseñados para un buen desempeño en la bandeja.</li>\n<li>🧹 <strong>Fácil de limpiar:</strong> mantiene la bandeja ordenada con menos esfuerzo.</li>\n<li>🌸 <strong>Sin fragancia:</strong> sin aromas artificiales, ideal para gatos sensibles a los olores fuertes.</li>\n<li>🪶 <strong>Ligera:</strong> más cómoda de transportar y de manejar.</li>\n</ul>\n<p dir="ltr"><strong>Natural, práctica y pensada para el cuidado de tu gato.</strong> Detalles que lo hacen ronronear.</p>\n<p dir="ltr"><strong>Detalles del producto</strong></p>\n<ul dir="ltr">\n<li>Formato: 3 x bolsa de 6 kg con asa</li>\n<li>Tipo: arena sanitaria natural aglomerante</li>\n<li>Base: bentonita</li>\n</ul>',
        price: 14970,
        compareAtPrice: 19767,
        image: '/images/productos/BENT3.png',
      },
      {
        handle: 'arena-sanitaria-premium-brr-con-carbon-activado-18kg-bentonita-control-de-olores-y-ultra-bajo-polvo',
        sku: 'BRR-CARB-18',
        title: '18kg Arena Premium Carbon Activado BRR',
        descriptionHtml:
          '<p dir="ltr"><strong>Alta absorción, máximo rendimiento. Mantiene el arenero limpio por más tiempo.</strong></p>\n<p dir="ltr">La arena premium Brr combina bentonita con carbón activado para ofrecer un control de olores efectivo y una aglomeración resistente. Su fórmula natural, con ingredientes seleccionados, está pensada para quienes quieren una arena de alto desempeño, cómoda para el gato y práctica para el día a día.</p>\n<p dir="ltr"><strong>Por qué elegir Brr Premium</strong></p>\n<ul dir="ltr">\n<li>🖤 <strong>Con carbón activado:</strong> ayuda a neutralizar los olores en la bandeja.</li>\n<li>🧺 <strong>Aglomeración resistente:</strong> forma grumos firmes y fáciles de retirar.</li>\n<li>☁️ <strong>Ultra bajo polvo:</strong> más limpieza en el ambiente y más comodidad al usarla.</li>\n<li>🌬️ <strong>Control de olores efectivo:</strong> mantiene el espacio fresco por más tiempo.</li>\n<li>⚖️ <strong>Rendimiento equilibrado:</strong> buen desempeño en el uso diario.</li>\n<li>🌿 <strong>Sin perfume:</strong> sin aromas artificiales, ideal para gatos sensibles a los olores fuertes.</li>\n<li>⭐ <strong>Calidad premium:</strong> detalles que hacen ronronear.</li>\n</ul>\n<p dir="ltr"><strong>Natural y de alto rendimiento.</strong> Una arena pensada para cuidar a tu gato y mantener tu hogar más limpio.</p>\n<p dir="ltr"><strong>Detalles del producto</strong></p>\n<ul dir="ltr">\n<li>Formato: 3 x bolsa de 6 kg con asa</li>\n<li>Tipo: arena sanitaria premium aglomerante</li>\n<li>Base: bentonita con carbón activado</li>\n</ul>',
        price: 19470,
        compareAtPrice: 22470,
        image: '/images/productos/BENTPREMIUM3.png',
      },
      {
        handle: 'arena-sanitaria-natural-brr-de-tofu-y-cassava-18-kg-premium-sostenible-y-premezclada',
        sku: 'BRR-TOFU-18',
        title: '18kg Arena de Tofu y Cassava Ultra Premium BRR',
        descriptionHtml:
          '<p dir="ltr"><strong>Cuida a tu gato y al planeta con la misma arena.</strong></p>\n<p dir="ltr">La arena sanitaria Brr combina tofu y cassava (yuca) en una mezcla vegetal premezclada, pensada para quienes buscan un producto natural, eficiente y sostenible. Su fórmula natural, con ingredientes seleccionados, ofrece un hogar más limpio y un planeta más verde.</p>\n<p dir="ltr"><strong>Por qué elegir Brr</strong></p>\n<ul dir="ltr">\n<li>🌿 <strong>Mezcla vegetal de tofu + cassava:</strong> fórmula natural, sin complicaciones.</li>\n<li>🧺 <strong>Aglomeración superior:</strong> forma grumos firmes que facilitan la limpieza de la bandeja.</li>\n<li>🌬️ <strong>Control de olores:</strong> mantiene el ambiente más fresco.</li>\n<li>☁️ <strong>Sin polvo:</strong> más cómoda para tu gato y para ti. Respira sin químicos.</li>\n<li>🐾 <strong>Bajo arrastre:</strong> menos granos fuera de la bandeja.</li>\n<li>✨ <strong>No se adhiere a la bandeja:</strong> se limpia más fácil.</li>\n<li>⭐ <strong>Calidad premium:</strong> detalles que hacen ronronear.</li>\n</ul>\n<p dir="ltr"><strong>Natural, eficiente y sostenible.</strong> Una alternativa vegetal a las arenas tradicionales, para un hogar más limpio y un planeta más verde.</p>\n<p dir="ltr"><strong>Detalles del producto</strong></p>\n<ul dir="ltr">\n<li>Formato: 3 x bolsa de 6 kg con asa</li>\n<li>Tipo: arena sanitaria premium para gatos</li>\n<li>Presentación: premezclada</li>\n</ul>',
        price: 29970,
        compareAtPrice: 39567,
        image: '/images/productos/TOFU3.png',
      },
    ],
  },
];

export const allProducts: Product[] = collections.flatMap((c) => c.products);

/**
 * Productos que no aparecen en el catálogo, la portada ni el buscador.
 * Solo se llega a ellos por su URL directa (p. ej. www.brr.cl/productos/demo).
 */
export const DEMO_PRODUCT: Product = {
  handle: 'demo',
  sku: 'BRR-DEMO',
  title: 'Producto de prueba BRR',
  descriptionHtml:
    '<p>Producto de prueba para verificar pagos y despachos. No corresponde a un producto real.</p>',
  price: 350,
  compareAtPrice: 350,
  image: '/images/productos/brr-bent-6kg.png',
};

const hiddenProducts: Product[] = [DEMO_PRODUCT];

/** true si todos los productos del carrito son el de prueba: ese pedido se despacha gratis (total $350, el mínimo que acepta Flow). */
export function isTestOnlyCart(handles: string[]): boolean {
  return handles.length > 0 && handles.every((h) => h === DEMO_PRODUCT.handle);
}

export function getProductByHandle(handle: string): Product | undefined {
  return allProducts.find((p) => p.handle === handle) ?? hiddenProducts.find((p) => p.handle === handle);
}

export function getCollectionByHandle(handle: string): Collection | undefined {
  return collections.find((c) => c.handle === handle);
}

export function getRelatedProducts(handle: string): Product[] {
  const collection = collections.find((c) => c.products.some((p) => p.handle === handle));
  if (!collection) return [];
  return collection.products.filter((p) => p.handle !== handle);
}

export function getProductWeightKg(product: Product): number {
  const match = product.title.match(/^(\d+)\s*kg/i);
  return match ? Number(match[1]) : 6;
}

const PACK_SIZE_BY_COLLECTION: Record<string, number> = {
  'pack-2': 2,
  'despreocupate-3pack': 3,
};

export function getPackSize(product: Product): number {
  const collection = collections.find((c) => c.products.some((p) => p.handle === product.handle));
  if (!collection) return 1;
  return PACK_SIZE_BY_COLLECTION[collection.handle] ?? 1;
}

export function getUnitPrice(product: Product): number | null {
  const packSize = getPackSize(product);
  if (packSize <= 1) return null;
  return Math.round(product.price / packSize);
}
