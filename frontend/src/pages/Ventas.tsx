import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { AbrirCajaRapida } from '../components/AbrirCajaRapida';
import { API_URL } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { ListadoVentas } from '../components/ListadoVentas';
import { ClienteVenta, type ClienteElegido } from '../components/ClienteVenta';

interface Producto {
  id_producto: number;
  nombre: string;
  descripcion: string | null;
  laboratorio_id: number | null;
  precio: number;
  condicion_iva_id: number;
  tipo_producto: string;
  stock_minimo: number | null;
  activo: boolean;
  stock: number;
}

interface LineaCarrito {
  producto: Producto;
  cantidad: number;
}

interface ObraSocialVenta {
  id_obra_social: number;
  nombre: string;
}

interface LineaCopago {
  producto_id: number;
  producto: string;
  cantidad: number;
  precio_unitario: number;
  categoria: string | null;
  importe: number;
  porcentaje_cobertura: number;
  cobertura: number;
  copago: number;
}

interface Copago {
  obra_social_id: number;
  obra_social: string;
  subtotal: number;
  monto_cobertura: number;
  total_a_pagar: number;
  lineas: LineaCopago[];
}

const MEDIOS_PAGO = [
  { valor: 'efectivo', etiqueta: 'Efectivo' },
  { valor: 'tarjeta_credito', etiqueta: 'Tarjeta de crédito' },
  { valor: 'tarjeta_debito', etiqueta: 'Tarjeta de débito' },
  { valor: 'transferencia', etiqueta: 'Transferencia' },
  { valor: 'qr', etiqueta: 'QR' },
];

function formatearMonto(valor: number) {
  return valor.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
}

// El backend manda "detail" como texto o como lista (errores 422)
function mensajeDeError(datos: unknown, porDefecto: string) {
  const detail = (datos as { detail?: unknown })?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && typeof detail[0]?.msg === 'string') return detail[0].msg;
  return porDefecto;
}

export function Ventas() {
  const { usuario } = useAuth();
  const token = usuario?.token;
  const puedeVender = usuario?.rol !== 'dueno';

  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [termino, setTermino] = useState('');
  const [carrito, setCarrito] = useState<LineaCarrito[]>([]);

  const [medioPago, setMedioPago] = useState('efectivo');
  const [enviando, setEnviando] = useState(false);
  const [errorVenta, setErrorVenta] = useState('');
  const [ventaOk, setVentaOk] = useState('');
  const [avisoVenta, setAvisoVenta] = useState('');
  // La venta se rechazó porque no hay una caja abierta: ofrecemos ir a abrirla
  const [sinCaja, setSinCaja] = useState(false);

  // Cobertura: obra social elegida ('' = venta particular) y copago calculado
  const [obrasSociales, setObrasSociales] = useState<ObraSocialVenta[]>([]);
  const [obraSocialId, setObraSocialId] = useState('');
  const [copago, setCopago] = useState<Copago | null>(null);
  const [calculando, setCalculando] = useState(false);
  const [errorCopago, setErrorCopago] = useState('');

  // Datos que pide el backend para una venta con cobertura
  const [cliente, setCliente] = useState<ClienteElegido | null>(null);
  const [recetaVerificada, setRecetaVerificada] = useState(false);

  // Se suma después de cada venta para que el listado se vuelva a pedir
  const [versionVentas, setVersionVentas] = useState(0);

  // Clave que identifica el pedido: si se reintenta el mismo pedido por un corte
  // de conexión, el backend no duplica la venta. Se renueva si cambia el carrito.
  const claveRef = useRef<string | null>(null);

  useEffect(() => {
    claveRef.current = null;
  }, [carrito, medioPago, obraSocialId, cliente, recetaVerificada]);

  const cargar = useCallback(async () => {
    if (!token) return;
    setCargando(true);
    setError('');
    try {
      const parametros = termino ? `?buscar=${encodeURIComponent(termino)}` : '';
      const respuesta = await fetch(`${API_URL}/productos${parametros}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (respuesta.status === 401) {
        setError('Tu sesión venció. Volvé a iniciar sesión.');
      } else if (respuesta.status === 403) {
        setError('No tenés permiso para ver los productos.');
      } else if (!respuesta.ok) {
        setError('No se pudieron cargar los productos.');
      } else {
        setProductos(await respuesta.json());
      }
    } catch {
      setError('No se pudo conectar con el servidor. Revisá tu conexión.');
    } finally {
      setCargando(false);
    }
  }, [token, termino]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Obras sociales activas para el selector
  useEffect(() => {
    if (!token || !puedeVender) return;
    fetch(`${API_URL}/obras-sociales`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : []))
      .then((datos) => setObrasSociales(datos))
      .catch(() => setObrasSociales([]));
  }, [token, puedeVender]);

  // Cada vez que cambia el carrito o la obra social, se recalcula el copago.
  // El cálculo no guarda nada ni toca el stock.
  useEffect(() => {
    if (!token || !obraSocialId || carrito.length === 0) return;
    let cancelado = false;
    setCalculando(true);
    setErrorCopago('');
    fetch(`${API_URL}/copago/calcular`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        obra_social_id: Number(obraSocialId),
        lineas: carrito.map((l) => ({
          producto_id: l.producto.id_producto,
          cantidad: l.cantidad,
        })),
      }),
    })
      .then(async (respuesta) => {
        if (cancelado) return;
        if (respuesta.status === 401) {
          setCopago(null);
          setErrorCopago('Tu sesión venció. Volvé a iniciar sesión.');
        } else if (respuesta.status === 403) {
          setCopago(null);
          setErrorCopago('No tenés permiso para calcular coberturas.');
        } else if (!respuesta.ok) {
          let datos: unknown = null;
          try {
            datos = await respuesta.json();
          } catch {
            // si la respuesta no es JSON, usamos el mensaje por defecto
          }
          setCopago(null);
          setErrorCopago(mensajeDeError(datos, 'No se pudo calcular la cobertura.'));
        } else {
          setCopago(await respuesta.json());
        }
      })
      .catch(() => {
        if (cancelado) return;
        setCopago(null);
        setErrorCopago('No se pudo conectar con el servidor. Revisá tu conexión.');
      })
      .finally(() => {
        if (!cancelado) setCalculando(false);
      });
    return () => {
      cancelado = true;
    };
  }, [token, obraSocialId, carrito]);

  function buscar(evento: FormEvent) {
    evento.preventDefault();
    setTermino(busqueda.trim());
  }

  function limpiarBusqueda() {
    setBusqueda('');
    setTermino('');
  }

  function agregar(producto: Producto) {
    setVentaOk('');
    setAvisoVenta('');
    setErrorVenta('');
    setSinCaja(false);
    setCarrito((actual) => {
      const existente = actual.find((l) => l.producto.id_producto === producto.id_producto);
      if (existente) {
        // No dejamos pasar el stock disponible
        if (existente.cantidad >= producto.stock) return actual;
        return actual.map((l) =>
          l.producto.id_producto === producto.id_producto
            ? { ...l, cantidad: l.cantidad + 1 }
            : l
        );
      }
      return [...actual, { producto, cantidad: 1 }];
    });
  }

  function cambiarCantidad(idProducto: number, cambio: number) {
    setCarrito((actual) =>
      actual
        .map((l) => {
          if (l.producto.id_producto !== idProducto) return l;
          // No dejamos pasar el stock disponible
          return { ...l, cantidad: Math.min(l.cantidad + cambio, l.producto.stock) };
        })
        .filter((l) => l.cantidad > 0)
    );
  }

  function quitar(idProducto: number) {
    setCarrito((actual) => actual.filter((l) => l.producto.id_producto !== idProducto));
  }

  function vaciarCarrito() {
    setCarrito([]);
  }

  async function confirmarVenta() {
    if (carrito.length === 0) return;
    setErrorVenta('');
    setVentaOk('');
    setAvisoVenta('');
    setSinCaja(false);
    if (!claveRef.current) claveRef.current = crypto.randomUUID();

    // Lo que mostraba la pantalla, para compararlo con lo que guarda el backend
    const totalMostrado = conCobertura && copago ? copago.total_a_pagar : null;

    const cuerpo: Record<string, unknown> = {
      medio_pago: medioPago,
      lineas: carrito.map((l) => ({
        producto_id: l.producto.id_producto,
        cantidad: l.cantidad,
      })),
      clave_operacion: claveRef.current,
    };
    if (conCobertura && cliente) {
      cuerpo.obra_social_id = Number(obraSocialId);
      cuerpo.cliente_id = cliente.id_cliente;
      cuerpo.receta_verificada = recetaVerificada;
    }

    setEnviando(true);
    try {
      const respuesta = await fetch(`${API_URL}/ventas`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(cuerpo),
      });
      if (respuesta.status === 401) {
        setErrorVenta('Tu sesión venció. Volvé a iniciar sesión.');
      } else if (respuesta.status === 403) {
        setErrorVenta('No tenés permiso para registrar ventas.');
      } else if (!respuesta.ok) {
        let datos: unknown = null;
        try {
          datos = await respuesta.json();
        } catch {
          // si la respuesta no es JSON, usamos el mensaje por defecto
        }
        const mensaje = mensajeDeError(datos, 'No se pudo registrar la venta.');
        setErrorVenta(mensaje);
        setSinCaja(respuesta.status === 409 && mensaje.startsWith('No hay una caja abierta'));
        cargar();
      } else {
        const venta = await respuesta.json();
        if (venta.obra_social_id) {
          setVentaOk(
            `Venta ${venta.numero_comprobante} registrada. Subtotal: ${formatearMonto(venta.subtotal)}. Cobertura: ${formatearMonto(venta.monto_cobertura)}. Total cobrado: ${formatearMonto(venta.total_a_pagar)}.`
          );
        } else {
          setVentaOk(
            `Venta ${venta.numero_comprobante} registrada. Total cobrado: ${formatearMonto(venta.total_a_pagar)}.`
          );
        }
        if (totalMostrado !== null && Math.abs(totalMostrado - venta.total_a_pagar) > 0.005) {
          setAvisoVenta(
            `Atención: la pantalla mostraba ${formatearMonto(totalMostrado)} pero se registró ${formatearMonto(venta.total_a_pagar)}. Revisá la venta.`
          );
        }
        setCarrito([]);
        setMedioPago('efectivo');
        setObraSocialId('');
        setCliente(null);
        setRecetaVerificada(false);
        cargar();
        setVersionVentas((v) => v + 1);
      }
    } catch {
      setErrorVenta(
        'No se pudo conectar con el servidor. Revisá tu conexión y volvé a confirmar: la venta no se duplica.'
      );
    } finally {
      setEnviando(false);
    }
  }

  const total = carrito.reduce((suma, l) => suma + l.producto.precio * l.cantidad, 0);
  const conCobertura = obraSocialId !== '';

  // Qué falta para poder confirmar una venta con cobertura
  const faltantes: string[] = [];
  if (conCobertura) {
    if (!cliente) faltantes.push('elegir el cliente');
    if (!recetaVerificada) faltantes.push('tildar la receta verificada');
    if (errorCopago) faltantes.push('resolver el error de cobertura');
    else if (calculando || !copago) faltantes.push('esperar el cálculo de la cobertura');
  }

  if (!puedeVender) {
    return (
      <div>
        <h2>Ventas</h2>
        <p>Tu rol solo puede consultar las ventas.</p>
        {token && <ListadoVentas token={token} version={versionVentas} puedeAnular={false} />}
      </div>
    );
  }

  return (
    <div>
      <h2>Ventas</h2>
      <div style={{ display: 'flex', gap: '32px', alignItems: 'flex-start' }}>
        <div style={{ flex: 2 }}>
          <form onSubmit={buscar} style={{ marginBottom: '12px' }}>
            <input
              placeholder="Buscar por nombre"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />{' '}
            <button type="submit">Buscar</button>
            {termino && (
              <>
                {' '}
                <button type="button" onClick={limpiarBusqueda}>
                  Ver todos
                </button>
              </>
            )}
          </form>

          {error ? (
            <p style={{ color: 'crimson' }}>
              {error} <button onClick={cargar}>Reintentar</button>
            </p>
          ) : cargando ? (
            <p>Cargando...</p>
          ) : productos.length === 0 ? (
            <p>No se encontraron productos.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {productos.map((p) => (
                  <tr key={p.id_producto}>
                    <td>{p.nombre}</td>
                    <td>{formatearMonto(p.precio)}</td>
                    <td>{p.stock}</td>
                    <td>
                      <button onClick={() => agregar(p)} disabled={p.stock <= 0}>
                        Agregar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div style={{ flex: 1 }}>
          <h3>Carrito</h3>
          {ventaOk && <p style={{ color: 'green' }}>{ventaOk}</p>}
          {avisoVenta && <p style={{ color: 'darkorange' }}>{avisoVenta}</p>}
          {errorVenta && <p style={{ color: 'crimson' }}>{errorVenta}</p>}
          {sinCaja && token && (
            <AbrirCajaRapida
              token={token}
              alAbrir={() => {
                setSinCaja(false);
                setErrorVenta('');
                setVentaOk('Caja abierta. Ya podés confirmar la venta.');
              }}
            />
          )}
          {carrito.length === 0 ? (
            <p>El carrito está vacío.</p>
          ) : (
            <div>
              <ul style={{ paddingLeft: '18px' }}>
                {carrito.map((l) => (
                  <li key={l.producto.id_producto} style={{ marginBottom: '8px' }}>
                    {l.producto.nombre}: {formatearMonto(l.producto.precio * l.cantidad)}
                    <div>
                      <button onClick={() => cambiarCantidad(l.producto.id_producto, -1)}>-</button>{' '}
                      {l.cantidad}{' '}
                      <button
                        onClick={() => cambiarCantidad(l.producto.id_producto, 1)}
                        disabled={l.cantidad >= l.producto.stock}
                      >
                        +
                      </button>{' '}
                      <button onClick={() => quitar(l.producto.id_producto)}>Quitar</button>
                    </div>
                  </li>
                ))}
              </ul>

              <div style={{ marginBottom: '12px' }}>
                <label>
                  Obra social:{' '}
                  <select value={obraSocialId} onChange={(e) => setObraSocialId(e.target.value)}>
                    <option value="">Sin obra social (particular)</option>
                    {obrasSociales.map((o) => (
                      <option key={o.id_obra_social} value={String(o.id_obra_social)}>
                        {o.nombre}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {!conCobertura && (
                <p>
                  <strong>Total: {formatearMonto(total)}</strong>
                </p>
              )}

              {conCobertura && (
                <div style={{ marginBottom: '12px' }}>
                  {errorCopago ? (
                    <p style={{ color: 'crimson' }}>{errorCopago}</p>
                  ) : calculando || !copago ? (
                    <p>Calculando cobertura...</p>
                  ) : (
                    <div>
                      <table>
                        <thead>
                          <tr>
                            <th>Producto</th>
                            <th>Cant.</th>
                            <th>Importe</th>
                            <th>Cubre</th>
                            <th>Copago</th>
                          </tr>
                        </thead>
                        <tbody>
                          {copago.lineas.map((l) => (
                            <tr key={l.producto_id}>
                              <td>{l.producto}</td>
                              <td>{l.cantidad}</td>
                              <td>{formatearMonto(l.importe)}</td>
                              <td>
                                {l.porcentaje_cobertura}%
                                {l.categoria === null && ' (sin categoría)'}
                              </td>
                              <td>{formatearMonto(l.copago)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <p>Subtotal: {formatearMonto(copago.subtotal)}</p>
                      <p>
                        Cobertura de {copago.obra_social}: -{formatearMonto(copago.monto_cobertura)}
                      </p>
                      <p>
                        <strong>Total a pagar: {formatearMonto(copago.total_a_pagar)}</strong>
                      </p>
                    </div>
                  )}
                </div>
              )}

              {conCobertura && token && (
                <div>
                  <ClienteVenta token={token} cliente={cliente} alElegir={setCliente} />
                  <p>
                    <label>
                      <input
                        type="checkbox"
                        checked={recetaVerificada}
                        onChange={(e) => setRecetaVerificada(e.target.checked)}
                      />{' '}
                      Receta verificada
                    </label>
                  </p>
                </div>
              )}

              <div style={{ marginBottom: '12px' }}>
                <label>
                  Medio de pago:{' '}
                  <select value={medioPago} onChange={(e) => setMedioPago(e.target.value)}>
                    {MEDIOS_PAGO.map((m) => (
                      <option key={m.valor} value={m.valor}>
                        {m.etiqueta}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {faltantes.length > 0 && (
                <p style={{ color: 'gray' }}>Para confirmar falta: {faltantes.join(', ')}.</p>
              )}
              <button className="boton-primario" onClick={confirmarVenta} disabled={enviando || faltantes.length > 0}>
                {enviando ? 'Registrando...' : 'Confirmar venta'}
              </button>{' '}
              <button onClick={vaciarCarrito} disabled={enviando}>
                Vaciar carrito
              </button>
            </div>
          )}
        </div>
      </div>

      {token && <ListadoVentas token={token} version={versionVentas} puedeAnular={true} />}
    </div>
  );
}