import { useCallback, useEffect, useState } from 'react';
import { API_URL } from '../config/api';
import { useAuth } from '../context/AuthContext';

interface ProductoReporte {
  producto_id: number;
  producto: string;
  tickets: number;
  unidades: number;
  importe: number;
  porcentaje_facturacion: number;
}

interface ReporteVentas {
  desde: string;
  hasta: string;
  cantidad_tickets: number;
  total_facturado: number;
  productos: ProductoReporte[];
}

type Modo = 'dia' | 'mes' | 'periodo';
type Orden = 'importe' | 'unidades';

function formatearMonto(valor: number) {
  return valor.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
}

// "2026-11-19" -> "19/11/2026"
function formatearFecha(fecha: string) {
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}

// Fecha de hoy como AAAA-MM-DD, en hora local
function hoyISO() {
  return new Date().toLocaleDateString('sv-SE');
}

// "2026-11" -> { desde: "2026-11-01", hasta: "2026-11-30" }
function rangoDelMes(mes: string) {
  const [anio, numero] = mes.split('-').map(Number);
  const ultimoDia = new Date(anio, numero, 0).getDate();
  return {
    desde: `${mes}-01`,
    hasta: `${mes}-${String(ultimoDia).padStart(2, '0')}`,
  };
}

function mensajeDeError(datos: unknown, porDefecto: string) {
  const detail = (datos as { detail?: unknown })?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && typeof detail[0]?.msg === 'string') return detail[0].msg;
  return porDefecto;
}

export function Reportes() {
  const { usuario } = useAuth();
  const token = usuario?.token;
  const esDueno = usuario?.rol === 'dueno';

  const [modo, setModo] = useState<Modo>('dia');
  const [dia, setDia] = useState(hoyISO());
  const [mes, setMes] = useState(hoyISO().slice(0, 7));
  const [desde, setDesde] = useState(hoyISO());
  const [hasta, setHasta] = useState(hoyISO());

  // Lo que se está consultando: se aplica al tocar "Ver reporte"
  const [consulta, setConsulta] = useState({ desde: hoyISO(), hasta: hoyISO() });
  const [orden, setOrden] = useState<Orden>('importe');

  const [reporte, setReporte] = useState<ReporteVentas | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [errorFiltro, setErrorFiltro] = useState('');

  const cargar = useCallback(async () => {
    if (!token) return;
    setCargando(true);
    setError('');
    try {
      const parametros = new URLSearchParams({ desde: consulta.desde, hasta: consulta.hasta });
      const respuesta = await fetch(`${API_URL}/reportes/ventas-por-producto?${parametros}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (respuesta.status === 401) {
        setError('Tu sesión venció. Volvé a iniciar sesión.');
      } else if (respuesta.status === 403) {
        setError('No tenés permiso para ver los reportes.');
      } else if (!respuesta.ok) {
        let datos: unknown = null;
        try {
          datos = await respuesta.json();
        } catch {
          // si la respuesta no es JSON, usamos el mensaje por defecto
        }
        setError(mensajeDeError(datos, 'No se pudo cargar el reporte.'));
      } else {
        setReporte(await respuesta.json());
      }
    } catch {
      setError('No se pudo conectar con el servidor. Revisá tu conexión.');
    } finally {
      setCargando(false);
    }
  }, [token, consulta]);

  useEffect(() => {
    if (esDueno) cargar();
  }, [esDueno, cargar]);

  function ver() {
    setErrorFiltro('');
    if (modo === 'dia') {
      if (!dia) {
        setErrorFiltro('Elegí un día.');
        return;
      }
      setConsulta({ desde: dia, hasta: dia });
    } else if (modo === 'mes') {
      if (!mes) {
        setErrorFiltro('Elegí un mes.');
        return;
      }
      setConsulta(rangoDelMes(mes));
    } else {
      if (!desde || !hasta) {
        setErrorFiltro('Elegí las dos fechas del período.');
        return;
      }
      if (hasta < desde) {
        setErrorFiltro('La fecha "hasta" no puede ser anterior a "desde".');
        return;
      }
      setConsulta({ desde, hasta });
    }
  }

  // El backend ordena por facturación; para ver los más vendidos ordenamos por unidades acá
  const productosOrdenados = reporte
    ? [...reporte.productos].sort((a, b) =>
        orden === 'unidades'
          ? b.unidades - a.unidades || a.producto.localeCompare(b.producto)
          : 0
      )
    : [];

  if (!esDueno) {
    return (
      <div>
        <h2>Reportes</h2>
        <p>Solo el dueño puede ver los reportes.</p>
      </div>
    );
  }

  return (
    <div>
      <h2>Reportes de ventas</h2>

      <p>
        <label>
          Ver por:{' '}
          <select value={modo} onChange={(e) => setModo(e.target.value as Modo)}>
            <option value="dia">Día</option>
            <option value="mes">Mes</option>
            <option value="periodo">Período</option>
          </select>
        </label>{' '}
        {modo === 'dia' && (
          <label>
            Día: <input type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
          </label>
        )}
        {modo === 'mes' && (
          <label>
            Mes: <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
          </label>
        )}
        {modo === 'periodo' && (
          <>
            <label>
              Desde: <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
            </label>{' '}
            <label>
              Hasta: <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
            </label>
          </>
        )}{' '}
        <button onClick={ver}>Ver reporte</button>
      </p>
      {errorFiltro && <p style={{ color: 'crimson' }}>{errorFiltro}</p>}

      {error ? (
        <p style={{ color: 'crimson' }}>
          {error} <button onClick={cargar}>Reintentar</button>
        </p>
      ) : cargando ? (
        <p>Cargando reporte...</p>
      ) : !reporte ? null : (
        <div>
          <p>
            Período:{' '}
            <strong>
              {reporte.desde === reporte.hasta
                ? formatearFecha(reporte.desde)
                : `${formatearFecha(reporte.desde)} al ${formatearFecha(reporte.hasta)}`}
            </strong>
          </p>
          <p>
            Ventas confirmadas: <strong>{reporte.cantidad_tickets}</strong> · Total facturado:{' '}
            <strong>{formatearMonto(reporte.total_facturado)}</strong>
          </p>

          {reporte.productos.length === 0 ? (
            <p>No hay ventas en este período.</p>
          ) : (
            <>
              <p>
                <label>
                  Ordenar por:{' '}
                  <select value={orden} onChange={(e) => setOrden(e.target.value as Orden)}>
                    <option value="importe">Facturación</option>
                    <option value="unidades">Unidades vendidas</option>
                  </select>
                </label>
              </p>
              <table>
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Tickets</th>
                    <th>Unidades</th>
                    <th>Importe</th>
                    <th>% de la facturación</th>
                  </tr>
                </thead>
                <tbody>
                  {productosOrdenados.map((p) => (
                    <tr key={p.producto_id}>
                      <td>{p.producto}</td>
                      <td>{p.tickets}</td>
                      <td>{p.unidades}</td>
                      <td>{formatearMonto(p.importe)}</td>
                      <td>
                        {p.porcentaje_facturacion.toLocaleString('es-AR', {
                          maximumFractionDigits: 2,
                        })}
                        %
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          <p style={{ color: 'gray' }}>
            Tickets: en cuántas ventas apareció el producto. Los importes son al precio final de
            lista con que se vendió, sin descontar lo que cubrió la obra social, y no incluyen las
            ventas anuladas.
          </p>
        </div>
      )}
    </div>
  );
}