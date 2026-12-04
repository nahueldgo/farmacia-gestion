from datetime import date, timedelta
from decimal import Decimal

import pytest
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool
from sqlmodel import Session

from fechas import hoy
from fefo import descontar_stock
from models import DetalleVenta, Lote, Venta
from schemas_ventas import LineaVenta
from servicios.base_ventas import RangoDeFechasInvalido, importe, juntar_lineas, resolver_periodo
from servicios.ventas import VentaYaAnulada, anular_venta, calcular_montos, formatear_comprobante

HOY = date(2026, 10, 29)


def test_el_comprobante_lleva_prefijo_y_ocho_digitos():
    assert formatear_comprobante(1) == "V-00000001"
    assert formatear_comprobante(123) == "V-00000123"


def test_el_importe_se_redondea_a_dos_decimales():
    assert importe(Decimal("33.335"), 3) == Decimal("100.01")
    assert importe(Decimal("10.00"), 4) == Decimal("40.00")


def test_un_producto_repetido_se_junta_en_una_sola_linea():
    lineas = [LineaVenta(producto_id=7, cantidad=2), LineaVenta(producto_id=3, cantidad=1), LineaVenta(producto_id=7, cantidad=3)]
    assert juntar_lineas(lineas) == {3: 1, 7: 5}


# Siempre se procesan en el mismo orden: así dos ventas simultáneas no se bloquean entre sí.
def test_las_lineas_se_ordenan_por_producto():
    lineas = [LineaVenta(producto_id=9, cantidad=1), LineaVenta(producto_id=2, cantidad=1)]
    assert list(juntar_lineas(lineas)) == [2, 9]


def test_los_montos_separan_gravado_y_exento():
    # 2 x $100 con IVA 21% y 1 x $50,50 exento
    montos = calcular_montos([(Decimal("100.00"), Decimal("21"), 2), (Decimal("50.50"), Decimal("0"), 1)])
    assert montos.subtotal == Decimal("250.50")
    assert montos.gravado == Decimal("200.00")
    assert montos.exento == Decimal("50.50")
    assert montos.total == Decimal("250.50")


def test_una_venta_solo_de_medicamentos_no_tiene_gravado():
    montos = calcular_montos([(Decimal("1200.00"), Decimal("0"), 3)])
    assert montos.gravado == Decimal("0")
    assert montos.exento == Decimal("3600.00")


def test_el_iva_reducido_tambien_cuenta_como_gravado():
    montos = calcular_montos([(Decimal("110.00"), Decimal("10.5"), 1)])
    assert montos.gravado == Decimal("110.00")
    assert montos.exento == Decimal("0")


def test_gravado_mas_exento_siempre_da_el_subtotal():
    montos = calcular_montos([(Decimal("33.33"), Decimal("21"), 3), (Decimal("10.10"), Decimal("0"), 7)])
    assert montos.gravado + montos.exento == montos.subtotal == montos.total


def test_sin_fechas_se_listan_las_ventas_de_hoy():
    assert resolver_periodo(None, None, HOY) == (HOY, HOY)


def test_con_una_sola_fecha_se_lista_ese_dia():
    assert resolver_periodo(date(2026, 10, 20), None, HOY) == (date(2026, 10, 20), date(2026, 10, 20))
    assert resolver_periodo(None, date(2026, 10, 20), HOY) == (date(2026, 10, 20), date(2026, 10, 20))


def test_con_las_dos_fechas_se_lista_el_rango():
    assert resolver_periodo(date(2026, 10, 1), date(2026, 10, 15), HOY) == (date(2026, 10, 1), date(2026, 10, 15))


def test_un_rango_de_un_solo_dia_es_valido():
    assert resolver_periodo(HOY, HOY, HOY) == (HOY, HOY)


def test_hasta_no_puede_ser_anterior_a_desde():
    with pytest.raises(RangoDeFechasInvalido):
        resolver_periodo(date(2026, 10, 15), date(2026, 10, 1), HOY)


# Una base en memoria con las tablas de ventas, su detalle y lotes: alcanza para probar la regla de anular.
@pytest.fixture
def session():
    motor = create_engine("sqlite://", poolclass=StaticPool)
    for tabla in (Venta, DetalleVenta, Lote):
        tabla.__table__.create(motor)
    with Session(motor) as sesion:
        yield sesion


def una_venta_confirmada(session, numero_comprobante="V-00000001"):
    venta = Venta(
        numero_comprobante=numero_comprobante, empleado_id=1, caja_id=1, medio_pago="efectivo",
        subtotal=Decimal("100"), total_a_pagar=Decimal("100"),
    )
    session.add(venta)
    session.commit()
    session.refresh(venta)
    return venta


def test_anular_guarda_quien_y_cuando(session):
    venta = anular_venta(session, una_venta_confirmada(session), id_empleado=7)
    assert venta.estado == "anulada"
    assert venta.empleado_anulacion_id == 7
    assert venta.fecha_anulacion is not None


def test_una_venta_anulada_no_se_anula_otra_vez(session):
    venta = anular_venta(session, una_venta_confirmada(session), id_empleado=7)
    with pytest.raises(VentaYaAnulada):
        anular_venta(session, venta, id_empleado=8)
    assert venta.empleado_anulacion_id == 7


def un_lote(session, cantidad, dias_para_vencer=30, numero="L1", producto=1):
    lote = Lote(
        producto_id=producto, numero_lote=numero, cantidad=cantidad,
        fecha_vencimiento=hoy() + timedelta(days=dias_para_vencer),
    )
    session.add(lote)
    session.commit()
    session.refresh(lote)
    return lote


# Registra en el detalle lo que descontó el stock, como hace la venta: (id_lote, cantidad) por cada lote usado.
def vender(session, venta, id_producto, cantidad):
    for id_lote, tomadas in descontar_stock(session, id_producto, cantidad):
        session.add(DetalleVenta(
            venta_id=venta.id_venta, producto_id=id_producto, lote_id=id_lote, cantidad=tomadas,
            precio_unitario=Decimal("10"), subtotal=Decimal("10") * tomadas,
        ))
    session.commit()


def test_anular_devuelve_las_unidades_al_lote(session):
    lote = un_lote(session, cantidad=10)
    venta = una_venta_confirmada(session)
    vender(session, venta, 1, 2)
    assert session.get(Lote, lote.id_lote).cantidad == 8

    anular_venta(session, venta, id_empleado=7)

    assert session.get(Lote, lote.id_lote).cantidad == 10


def test_anular_devuelve_a_cada_lote_lo_que_se_le_saco(session):
    vence_antes = un_lote(session, cantidad=3, dias_para_vencer=10, numero="L1")
    vence_despues = un_lote(session, cantidad=10, dias_para_vencer=60, numero="L2")
    venta = una_venta_confirmada(session)
    vender(session, venta, 1, 5)  # 3 del que vence antes y 2 del siguiente
    assert session.get(Lote, vence_antes.id_lote).cantidad == 0
    assert session.get(Lote, vence_despues.id_lote).cantidad == 8

    anular_venta(session, venta, id_empleado=7)

    assert session.get(Lote, vence_antes.id_lote).cantidad == 3
    assert session.get(Lote, vence_despues.id_lote).cantidad == 10


def test_varias_lineas_del_mismo_lote_se_devuelven_juntas(session):
    lote = un_lote(session, cantidad=10)
    venta = una_venta_confirmada(session)
    vender(session, venta, 1, 2)
    vender(session, venta, 1, 3)
    assert session.get(Lote, lote.id_lote).cantidad == 5

    anular_venta(session, venta, id_empleado=7)

    assert session.get(Lote, lote.id_lote).cantidad == 10


def test_anular_dos_veces_no_devuelve_dos_veces(session):
    lote = un_lote(session, cantidad=10)
    venta = una_venta_confirmada(session)
    vender(session, venta, 1, 2)
    anular_venta(session, venta, id_empleado=7)

    with pytest.raises(VentaYaAnulada):
        anular_venta(session, venta, id_empleado=8)

    assert session.get(Lote, lote.id_lote).cantidad == 10


def test_anular_una_venta_sin_detalle_no_toca_ningun_lote(session):
    lote = un_lote(session, cantidad=10)

    anular_venta(session, una_venta_confirmada(session), id_empleado=7)

    assert session.get(Lote, lote.id_lote).cantidad == 10


# El caso del mostrador: se cobró mal, se anula y se vuelve a cobrar. Con la última unidad también tiene que andar.
def test_anular_y_volver_a_cobrar_descuenta_una_sola_vez(session):
    lote = un_lote(session, cantidad=1)
    venta = una_venta_confirmada(session)
    vender(session, venta, 1, 1)
    assert session.get(Lote, lote.id_lote).cantidad == 0

    anular_venta(session, venta, id_empleado=7)
    otra_venta = una_venta_confirmada(session, numero_comprobante="V-00000002")
    vender(session, otra_venta, 1, 1)

    assert session.get(Lote, lote.id_lote).cantidad == 0
