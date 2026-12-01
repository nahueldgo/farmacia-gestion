const ESPERAS_MS = [1000, 2000, 4000, 8000];

function esperar(ms: number) {
  return new Promise((resolver) => setTimeout(resolver, ms));
}

function sePuedeReintentar(entrada: RequestInfo | URL, init?: RequestInit): boolean {
  const metodo = (
    init?.method ?? (entrada instanceof Request ? entrada.method : 'GET')
  ).toUpperCase();
  if (metodo === 'GET') return true;

  const url =
    typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
  // La venta se puede reintentar sin duplicarse porque lleva clave_operacion.
  return metodo === 'POST' && /\/ventas\/?(\?.*)?$/.test(url);
}

export function activarReintentos() {
  const fetchOriginal = window.fetch.bind(window);

  window.fetch = async (entrada, init) => {
    if (!sePuedeReintentar(entrada, init)) return fetchOriginal(entrada, init);

    for (let intento = 0; ; intento++) {
      try {
        return await fetchOriginal(entrada, init);
      } catch (error) {
        const cancelado = error instanceof DOMException && error.name === 'AbortError';
        if (cancelado || intento >= ESPERAS_MS.length) throw error;
        await esperar(ESPERAS_MS[intento]);
      }
    }
  };
}