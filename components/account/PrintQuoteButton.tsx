'use client';

export default function PrintQuoteButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden fixed right-6 top-6 rounded-full bg-foreground px-6 py-3 text-sm font-bold text-background shadow-lg"
    >
      Imprimir / Guardar como PDF
    </button>
  );
}
