/** Cuenta donde los clientes transfieren directo, sin pasar por Flow. Se muestra en el checkout. */
export const BANK_ACCOUNT = {
  titular: 'Comercializadora Conkers SpA',
  rut: '78.030.723-4',
  banco: 'Mercado Pago',
  tipo: 'Cuenta Vista',
  numero: '1087395320',
};

export const DIRECT_TRANSFER_NOTE =
  'Nuestro equipo revisará tus datos y se pondrá en contacto contigo una vez que se haya confirmado la transferencia al banco para coordinar el despacho.';

/** Tamaño máximo del comprobante, ya comprimido por el navegador. */
export const MAX_PROOF_BYTES = 700 * 1024;
