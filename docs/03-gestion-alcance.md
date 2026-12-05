# Gestión del Alcance

**Proyecto:** Sistema de Gestión de Ventas y Cobertura para Farmacia de Pueblo  
**Equipo:** Esper, Amira · Dugo, Nahuel

Este documento reúne la descripción del problema y de la solución, los objetivos con la forma de comprobar cada uno, el alcance ("Incluye" / "No incluye"), la prioridad de los módulos y el plan de trabajo con su desvío. El resumen del proyecto está en el [README](../README.md). Además, profundiza en el marco de referencia de las reglas de cobertura, en los **criterios de aceptación** de los módulos principales (usando el formato Given/When/Then) y en la justificación de lo que queda fuera.

## Descripción del problema

Este proyecto parte de una situación simulada, planteada a partir de cómo trabaja una farmacia de un pueblo pequeño. Para contrastar el problema se hizo una encuesta a farmacias (13 respuestas), que lo valida en parte; los resultados están en [Análisis de Riesgos, Supuestos y Restricciones](./01-analisis-riesgos-supuestos-restricciones.md).

Una farmacia de un pueblo pequeño no cuenta con un sistema propio de gestión de ventas. La mayoría de sus operaciones son ventas de mostrador (medicamentos de venta libre, perfumería, elementos de cuidado personal, y venta de medicamentos sin cobertura), pero una porción corresponde a pacientes con cobertura de obras sociales locales, mutuales o gremios que no están integradas a validadores formales (como IMED/Farmalink o las plataformas de los colegios de farmacéuticos), por no ser económicamente viable para entidades de ese tamaño.

Hoy esa validación se resuelve manualmente: por conocimiento directo de las reglas de cada entidad, consulta telefónica o planillas a mano para calcular descuento y copago, incluyendo el registro de pagos con tarjeta de crédito, tarjeta de débito, transferencia o QR. Este proceso es tan engorroso que en la práctica muchas farmacias terminan evitando la venta con obra social (ofreciendo en su lugar medicamentos sin descuento o genéricos), lo que en varios casos termina llevando a que el cliente compre en otra farmacia. Esto no es una decisión comercial libre, sino consecuencia de no contar con una herramienta que simplifique ese circuito. Al cierre del día, además, la caja se arma manualmente cruzando ventas, descuentos y medios de pago.

Esto genera pérdida de ventas evitables, errores de cálculo en descuentos/copagos que derivan en diferencias de caja, falta de trazabilidad histórica de ventas y rotación de productos, y doble carga administrativa al cierre. El impacto aproximado de cada uno de estos problemas se resume en [Análisis de Riesgos, Supuestos y Restricciones](./01-analisis-riesgos-supuestos-restricciones.md#impacto-estimado-y-validación).

La propuesta surge de un relevamiento informal con una profesional farmacéutica y bioquímica en actividad, quien confirmó esta problemática, y de la consulta a un farmacéutico que trabaja con un sistema comercial de gestión (ver [Gestión de Interesados](./02-gestion-interesados.md)).

## Descripción de la solución

Aplicación de escritorio para uso interno de la farmacia, con backend y base de datos alojados en la nube. La usan tres perfiles: el auxiliar de farmacia/cajero/personal de mostrador, el farmacéutico/a y el dueño/a o gerente (sus necesidades están en [Gestión de Interesados](./02-gestion-interesados.md)). Centraliza el registro de ventas de mostrador y con cobertura de obras sociales locales/gremiales y automatiza el cálculo de copagos mediante reglas de cobertura configurables, definidas una vez por la farmacéutica según lo que cada entidad informa, sobre la base de los pisos mínimos del PMO (ver [Marco de referencia: pisos del PMO](#marco-de-referencia-pisos-del-pmo)). El cierre de caja diario y la trazabilidad de lotes/vencimientos de stock completan el sistema. No incluye una tienda online para clientes finales: es el software de gestión interna de la farmacia.

A diferencia de sistemas comerciales como NOVA EVO o GEMA, esta propuesta no reemplaza la validación formal cuando existe, sino que cubre el segmento de coberturas que hoy se resuelven completamente a mano, calculando el copago automáticamente e integrándolo al registro de venta, stock y caja. Como el cálculo se hace dentro del propio sistema, con las reglas cargadas por la farmacia, no depende de la respuesta de un validador externo, cuya caída frenaría la venta (una necesidad confirmada como crítica en la consulta con el farmacéutico que usa un sistema comercial de gestión).

Por qué es de escritorio y no web está en [Decisiones de Arquitectura](./04-decisiones-de-arquitectura.md#por-qué-aplicación-de-escritorio-y-por-qué-electron).

**Diseño extensible.** El cálculo de cobertura está preparado para sumar a futuro validadores externos y otras extensiones sin rediseñar el resto del sistema; cómo y cuáles está en [Decisiones de Arquitectura](./04-decisiones-de-arquitectura.md#diseño-extensible-patrón-strategy-y-extensiones-futuras).

## Objetivos

**Objetivo general:** desarrollar una aplicación de escritorio que centralice el registro de ventas de una farmacia (mostrador y con cobertura de obras sociales locales/gremiales), automatizando el cálculo de copagos mediante reglas configurables y el cierre de caja, para reducir la fricción administrativa que hoy lleva a evitar este tipo de ventas.

**Objetivos específicos:**
- Reducir el tiempo de atención en el mostrador para cualquier tipo de venta.
- Aumentar la proporción de ventas con obra social local/gremial efectivamente atendidas, hoy resignadas por la complejidad administrativa.
- Reducir a cero las diferencias de caja originadas en errores de cálculo manual de copagos.
- Eliminar la doble carga de trabajo administrativa al cierre del día.
- Dar visibilidad y trazabilidad al dueño/gerente sobre el desempeño real del negocio.
- Sostener la responsabilidad individual de cada operación de venta, identificando qué empleado la realizó.

**Cómo se comprueba cada objetivo.** Para que los objetivos sean medibles y tengan plazo (el formato SMART que se vio en la cátedra de Gestión de Desarrollo de Software), cada uno se asocia a un resultado que se puede verificar y a los criterios de aceptación que lo cubren. El plazo es el mismo para todos: el desarrollo planificado hasta el 14/11/2026, que terminó el 01/12/2026 (ver [Plan de trabajo](#plan-de-trabajo)).

| Objetivo específico | Cómo se comprueba | Criterios |
|---|---|---|
| Reducir el tiempo de atención en el mostrador | La venta se registra en una sola pantalla y el copago se calcula al instante, sin consulta telefónica ni planilla | CA-1, CA-3, CA-8 |
| Aumentar las ventas con obra social atendidas | Una venta con cobertura se completa en una sola operación, con cliente y receta verificada | CA-11, CA-12 |
| Reducir a cero las diferencias de caja por cálculo manual | La cobertura más lo que paga el cliente da siempre el subtotal, y el cierre calcula la diferencia contra lo contado | CA-10, CA-23, CA-26 |
| Eliminar la doble carga al cierre del día | El cierre muestra el consolidado por tipo de venta y medio de pago, sin cruzar planillas | CA-23, CA-25 |
| Dar visibilidad y trazabilidad al dueño/gerente | Reportes por día, mes o período, historial de ventas y de cierres | CA-21, CA-27, CA-28 a CA-31 |
| Sostener la responsabilidad individual de cada venta | Cada venta queda vinculada al empleado que la hizo, y la anulación registra quién y cuándo | CA-22, CA-34 |

Lo que el sistema comprueba es que la herramienta resuelve cada punto. Cuánto se reduce el tiempo o cuánto aumentan las ventas atendidas depende del uso real en una farmacia, que no se midió: las cifras de impacto siguen siendo estimaciones (ver [Impacto estimado y validación](./01-analisis-riesgos-supuestos-restricciones.md#impacto-estimado-y-validación)).

## Alcance

**Incluye:**
- Registro de ventas de mostrador (medicamentos de venta libre, perfumería, elementos de cuidado personal y medicamentos sin cobertura).
- Actualización de precios y catálogo de productos.
- Módulo de configuración de reglas de cobertura por obra social/entidad.
- Cálculo automático de copago al momento de la venta, con respuesta inmediata.
- Registro de medios de pago (efectivo, tarjeta de crédito, tarjeta de débito, transferencia y QR).
- Cierre de caja diario automatizado (consolidado por tipo de venta y medio de pago).
- Control de stock con trazabilidad de lotes y vencimientos (alertas de stock por vencer).
- Reportes y estadísticas históricas: cantidad de tickets por producto, porcentajes de facturación, filtrables por día, mes y período.
- Gestión de usuarios con roles (auxiliar de farmacia/cajero/personal de mostrador, farmacéutico/a titular, dueño/gerente) e identificador único por empleado, vinculado a cada venta registrada.

**No incluye:**
- Integración real con validadores formales de obras sociales (IMED, el sistema de validación de Farmalink, COFA, u otros propios de obras sociales grandes): el diseño queda preparado para incorporarlo a futuro, pero no se implementa en este TFI. La justificación completa de lo que queda fuera está en [Justificación de lo que queda fuera de esta versión](#justificación-de-lo-que-queda-fuera-de-esta-versión).
- Tienda online / venta a clientes por web (extensión futura posible, ver [Decisiones de Arquitectura](./04-decisiones-de-arquitectura.md#diseño-extensible-patrón-strategy-y-extensiones-futuras)).
- Modo offline (ver [Análisis de Riesgos, Supuestos y Restricciones](./01-analisis-riesgos-supuestos-restricciones.md)).
- Integración con hardware específico (lector de código de barras, impresora térmica).
- Facturación electrónica / integración con ARCA (ex AFIP).
- Gestión de compras a proveedores o reposición automática de stock.
- Aplicación móvil nativa.
- Trazabilidad detallada de ajustes manuales de stock: se permite corregir el stock manualmente, pero sin registro histórico de los ajustes. Queda como extensión futura posible, ver [Justificación de lo que queda fuera de esta versión](#justificación-de-lo-que-queda-fuera-de-esta-versión).

## Prioridad de los módulos

Los módulos se ordenaron con el método MoSCoW (debe, debería, podría, no va), visto en la cátedra de Gestión de Desarrollo de Software. El orden sale de lo que ya se decidió en [Análisis de Riesgos, Supuestos y Restricciones](./01-analisis-riesgos-supuestos-restricciones.md): qué se recorta primero si el cronograma se atrasa y qué no se toca.

| Prioridad | Módulos | Por qué |
|---|---|---|
| **Debe** (no se recorta) | Usuarios y roles; ventas con catálogo y stock por lotes; motor de cobertura | El motor de cobertura y el registro de ventas son el núcleo del valor del proyecto; sin usuarios y sin stock no se puede vender |
| **Debería** | Cierre de caja | Si el atraso persistía, se simplificaba a un registro manual asistido, sin cálculo automático de diferencias |
| **Podría** | Detalle de reportes | Era lo primero que se recortaba, dejando solo el consolidado básico que ya genera la caja |
| **No va en esta versión** | Lo que figura en "No incluye" | Reducción activa del alcance (ver [Justificación](#justificación-de-lo-que-queda-fuera-de-esta-versión)) |

Al final se implementaron todos los módulos, así que no hizo falta aplicar ningún recorte: el atraso se absorbió extendiendo el plazo, como se explica en el plan de trabajo.

## Plan de trabajo

**Inicio:** 07/09/2026. **Fin planificado:** 14/11/2026. **Fin real del desarrollo:** 01/12/2026, con el despliegue en la nube. **Entrega final (informe y video):** prevista entre diciembre de 2026 y febrero de 2027.

La división por Backend / Frontend / Conexión de cada etapa está armada en el [tablero de Trello](https://trello.com/b/xqg3934a/sistema-gestion-farmacia-tfi), donde cada módulo tiene sus tareas separadas y con fecha límite cargada. La columna "Planificado" muestra el cronograma, con duraciones estimadas, que se ajustó por la modificación de tareas de cada módulo; la columna "Real" muestra cuándo se hizo cada etapa, como se explica debajo de la tabla. En el cronograma planificado algunas etapas se solapan (las etapas 3 y 4 entre el 12/10 y el 20/10) porque el backend y el frontend avanzan en paralelo.

| Etapa | Planificado | Real | Desvío del fin | Backend | Frontend | Conexión |
|---|---|---|---|---|---|---|
| **1. Setup + modelado de BD** | 07/09 - 13/09 | 05/09 - 14/09 | +1 día | Config. FastAPI + Docker Compose + conexión a BD; diseño de esquema con diagramas UML y DDL inicial | Setup Vite + React, estructura de carpetas | Config. inicial de Electron apuntando al build de Vite |
| **2. Usuarios y roles** | 14/09 - 28/09 | 20/09 - 19/10 | +21 días | Endpoints login/JWT, modelo de usuario y roles, gestión de empleados y usuarios, datos iniciales del catálogo | Pantalla de login, layout con navegación según rol, pantalla de gestión de empleados | Login end-to-end probado |
| **3. Ventas + catálogo/stock** | 29/09 - 20/10 | 02/10 - 26/11 | +37 días | CRUD productos/lotes y catálogos, lógica FEFO, endpoint de venta de mostrador y anulación | Pantallas de stock/alertas, pantalla de venta de mostrador | Stock conectado y flujo de venta de mostrador de punta a punta |
| **4. Motor de reglas de cobertura** | 12/10 - 30/10 | 04/11 - 26/11 | +27 días | Modelo obra social + reglas por categoría, patrón Strategy, cálculo de copago e integración en la venta con cobertura | Configuración de obras sociales, integración en pantalla de venta | Cálculo de copago en tiempo real y venta completa con cobertura, testeada caso por caso |
| **5. Cierre de caja** | 31/10 - 06/11 | 10/11 - 28/11 | +22 días | Apertura/cierre, movimientos manuales, diferencias de arqueo | Pantalla de arqueo por medio de pago | Caja conectada al backend |
| **6. Reportes** | 07/11 - 11/11 | 13/11 - 28/11 | +17 días | Endpoints de estadísticas históricas | Pantallas de reportes | Reportes conectados al backend |
| **7. Testing, ajustes y despliegue** | 12/11 - 14/11 | 26/11 - 01/12 | +17 días | Despliegue del backend y de la base en la nube, pruebas end-to-end y corrección de bugs | Reintentos automáticos ante cortes de conexión | Instalador de escritorio apuntando al backend desplegado |
| **Entrega final** | 14/11 | Entre diciembre de 2026 y febrero de 2027 (previsto) | Por definir | Documentación final e informe | Video de presentación | Revisión de que el informe, el video y el README describan el sistema que existe |

**Planificado y real.** El cronograma planificado terminaba el 14/11. El backend se completó casi en término (el último módulo, Reportes, quedó el 13/11); el atraso vino del frontend y de la conexión de cada módulo, que se completaron entre el 19/11 y el 01/12, junto con el despliegue en la nube. Como la defensa ante el comité es en febrero de 2027, se priorizó tener el sistema completo y desplegado antes de cerrar el informe. Las fechas reales salen del historial de commits del repositorio. Registrar el plan junto con lo que pasó de verdad muestra dónde estuvo el desvío.

La columna "Desvío del fin" cuenta los días entre la fecha de fin planificada y la real. El desvío total del desarrollo fue de 17 días (del 14/11 al 01/12). La etapa más afectada fue la 3, Ventas con catálogo y stock: se planificó en 22 días corridos y llevó 56. Es el riesgo de plazos ajustados de [Análisis de Riesgos, Supuestos y Restricciones](./01-analisis-riesgos-supuestos-restricciones.md#riesgos-identificados) hecho realidad, y la mitigación elegida (proteger el núcleo y no recortar) permitió completar todos los módulos.

## Marco de referencia: pisos del PMO

El PMO (Programa Médico Obligatorio) argentino fija pisos mínimos legales de cobertura que toda entidad debe cumplir, y que puede igualar o mejorar:

- **40%** para medicamentos ambulatorios en general.
- **70%** para enfermedades crónicas prevalentes (por ejemplo, hipertensión).
- **100%** para categorías específicas como oncológicos, diabetes (medicamentos e insulina, Ley 23.753), anticonceptivos (Ley 25.673), HIV y discapacidad (Ley 24.901).

El sistema permite configurar estos porcentajes por categoría de medicamento y por entidad, ya que en la práctica varían según lo que cada obra social o mutual local decida ofrecer por encima del piso legal. Cómo se modela esto en la base de datos está en [Diseño de la Base de Datos](./05-diseno-de-base-de-datos.md) (`CategoriaCoberturaObraSocial` y `ReglaCobertura`).

## Requisitos no funcionales y de dominio

Además de lo que el sistema hace, se definió cómo debe comportarse (requisitos no funcionales) y qué reglas vienen del rubro (requisitos de dominio), dos tipos de requisito vistos en la cátedra de Gestión de Desarrollo de Software. Los no funcionales se ordenan con los criterios de calidad de esa cátedra.

| Criterio de calidad | Requisito | Cómo se cumple |
|---|---|---|
| Funcionalidad | Completar el circuito del problema, de la venta al cierre de caja | [Criterio de éxito](#criterio-de-éxito-del-proyecto) y CA-1 a CA-34 |
| Confiabilidad | Que una venta no quede a medias, no se duplique y no venda dos veces la misma unidad; tolerar un corte breve de conexión | CA-2, CA-17 y CA-19; reintentos automáticos ante cortes (ver [Riesgos](./01-analisis-riesgos-supuestos-restricciones.md#riesgos-identificados)) |
| Usabilidad | Que el personal de mostrador cargue una venta de forma ágil, con las pantallas que corresponden a su rol | Interés del auxiliar en [Gestión de Interesados](./02-gestion-interesados.md) y CA-34; no se midió con usuarios reales |
| Eficiencia | Que el copago se calcule al instante al vender | CA-3 y CA-8; no se fijó un tiempo máximo ni se midió |
| Seguridad | Acceso solo con usuario y contraseña, funciones según el rol, sin revelar qué usuarios existen | CA-6, CA-18, CA-31, CA-32 y CA-33; token de 60 minutos |
| Mantenibilidad | Poder cambiar una parte sin romper las demás | Backend por capas y un archivo por tema (ver [Arquitectura Interna](./06-arquitectura-y-modulos.md#arquitectura-interna-del-backend)), pruebas automáticas y documentación en el mismo repositorio |
| Portabilidad | Usarse en la PC del mostrador y poder instalarse | Aplicación de escritorio con instalador de Windows; backend con Docker Compose o manual (ver el [README](../README.md#instalación-y-ejecución)). No hay versión web ni móvil |

**Requisitos de dominio.** Vienen de la normativa y de la práctica de la farmacia, no del pedido de un usuario:
- Los porcentajes de cobertura parten de los pisos del PMO (ver [Marco de referencia](#marco-de-referencia-pisos-del-pmo)) y se configuran por categoría y por entidad.
- Una venta con obra social exige cliente y receta verificada (CA-11 y CA-12).
- Los medicamentos están exentos de IVA y el resto de los productos lleva el 21 % (CA-29; ver los supuestos en [Análisis de Riesgos](./01-analisis-riesgos-supuestos-restricciones.md#supuestos)).
- Los días y los meses de los reportes se cuentan en hora de Argentina (CA-21 y CA-30).

## Criterios de aceptación por módulo

Cada criterio se escribe en el formato Dado / Cuando / Entonces, visto en la cátedra de Gestión de Desarrollo de Software para especificar requerimientos: describe una situación concreta y el resultado esperado, de modo que se puede comprobar con una prueba.

### Registro de venta de mostrador

**CA-1. Dado que** el auxiliar de farmacia (cajero/personal de mostrador) selecciona uno o más medicamentos de venta libre.
**Cuando** confirma la venta con un medio de pago válido (efectivo, tarjeta de crédito, tarjeta de débito, transferencia o QR).
**Entonces** el sistema registra la venta, descuenta el stock correspondiente y la incluye en el cierre de caja del día.

### Integridad transaccional del registro de una venta

**CA-2. Dado que** un empleado confirma una venta con una o más líneas de producto.
**Cuando** el sistema registra la operación.
**Entonces** la venta, sus líneas de detalle y el descuento de stock correspondiente se guardan como una única operación atómica; si cualquier paso falla, no queda ningún registro parcial.

### Cálculo automático de copago

**CA-3. Dado que** existe una regla de cobertura configurada para la obra social/entidad del cliente.
**Cuando** se registra una venta asociada a esa entidad.
**Entonces** el sistema calcula automáticamente el copago según el porcentaje configurado (ej. PMO 100%, crónicos 70%, ambulatorios 40%) y lo refleja en el total a cobrar, con respuesta inmediata.

### Configuración de reglas de cobertura

**CA-4. Dado que** el farmacéutico/a necesita dar de alta una nueva obra social local/gremial.
**Cuando** carga el nombre de la entidad y, para cada categoría de medicamento que la entidad decide cubrir (ambulatorio, crónico, oncológico, etc.), el porcentaje de cobertura correspondiente.
**Entonces** esas reglas quedan disponibles para ser aplicadas en futuras ventas sin necesidad de cálculo manual.

**CA-5. Dado que** una obra social ya tiene una regla para una categoría.
**Cuando** el farmacéutico vuelve a cargar esa categoría con otro porcentaje.
**Entonces** el sistema reemplaza el porcentaje anterior y no crea una segunda regla; solo se aceptan porcentajes de 0 a 100 con hasta dos decimales, y cargar 0 equivale a que la obra social no cubra esa categoría.

### Quién configura las obras sociales y quién las consulta

**CA-6. Dado que** el auxiliar de farmacia, el farmacéutico/a y el dueño/gerente tienen cada uno su usuario.
**Cuando** intentan dar de alta, editar, dar de baja o reactivar una obra social, o cambiar sus porcentajes de cobertura.
**Entonces** el sistema se lo permite solo al farmacéutico; los tres roles pueden consultar las obras sociales activas y sus reglas, y solo el farmacéutico puede ver las dadas de baja.

### Obra social dada de baja

**CA-7. Dado que** una obra social dejó de operar con la farmacia.
**Cuando** el farmacéutico la da de baja.
**Entonces** deja de ofrecerse y de poder usarse en un cálculo de copago, pero conserva sus ventas y sus reglas de cobertura, y puede reactivarse.

### Cálculo del copago antes de confirmar la venta

**CA-8. Dado que** el auxiliar o el farmacéutico eligió una obra social y los productos de una venta.
**Cuando** el sistema calcula el copago.
**Entonces** devuelve, para cada producto, el porcentaje que cubre la obra social según la categoría del medicamento, lo que paga la obra social y lo que paga el cliente, y los totales (subtotal, cobertura y total a cobrar), sin registrar la venta ni descontar stock; el dueño no puede usar este cálculo.

**CA-9. Dado que** un producto no tiene categoría de cobertura, o la obra social no tiene regla para su categoría.
**Cuando** se calcula el copago.
**Entonces** ese producto se cobra completo, sin cobertura.

**CA-10. Dado que** la cobertura de cada producto se calcula por separado y se redondea a dos decimales.
**Cuando** se suman las líneas.
**Entonces** la cobertura más lo que paga el cliente da siempre el subtotal, sin diferencias de centavos.

### Registro de una venta con obra social

**CA-11. Dado que** el auxiliar o el farmacéutico elige una obra social, identifica al cliente y confirma que verificó la receta.
**Cuando** confirma la venta.
**Entonces** el sistema registra una sola operación con la venta, su detalle, el descuento de stock y la cobertura: guarda la obra social, el cliente, el monto que cubre la obra social y el total a pagar, iguales a los del cálculo previo, y deja constancia de que la receta se verificó.

### Control de cliente y receta en la venta con cobertura

**CA-12. Dado que** se intenta registrar una venta con obra social.
**Cuando** falta el cliente, la receta no está verificada, el cliente no existe, la obra social no existe o está dada de baja, o no hay una caja abierta.
**Entonces** el sistema rechaza la operación con el motivo y no guarda la venta ni descuenta stock.

**CA-13. Dado que** se registra una venta de mostrador sin obra social.
**Cuando** el pedido trae un cliente o la confirmación de receta.
**Entonces** el sistema lo rechaza: las ventas sin cobertura no llevan cliente ni receta.

### Trazabilidad de lotes y vencimientos

**CA-14. Dado que** un producto tiene múltiples lotes con distintas fechas de vencimiento.
**Cuando** se registra una venta de ese producto.
**Entonces** el sistema descuenta stock priorizando el lote más próximo a vencer, y los lotes vencidos o próximos a vencer figuran en las alertas de vencimiento.

### Descuento de stock al vender

**CA-15. Dado que** un producto tiene lotes con distintas fechas de vencimiento y cantidades.
**Cuando** se confirma una venta de una cantidad determinada de ese producto.
**Entonces** el sistema descuenta primero del lote que vence antes, y si ese lote no alcanza, completa con el siguiente, los lotes vencidos y los agotados no se tienen en cuenta, y un lote que vence hoy se puede vender durante todo el día.

**CA-16. Dado que** la suma de los lotes vendibles de un producto es menor a la cantidad pedida.
**Cuando** se intenta confirmar la venta.
**Entonces** el sistema rechaza la operación, informa que no hay stock suficiente y no descuenta nada de ningún lote.

**CA-17. Dado que** dos ventas simultáneas piden el mismo producto.
**Cuando** ambas se confirman al mismo tiempo.
**Entonces** el sistema procesa el descuento de forma que ninguna unidad se venda dos veces.

### Quién registra las ventas y quién solo las consulta

**CA-18. Dado que** el auxiliar de farmacia, el farmacéutico/a y el dueño/gerente tienen cada uno su usuario.
**Cuando** intentan registrar o anular una venta.
**Entonces** el sistema se lo permite al auxiliar y al farmacéutico y se lo rechaza al dueño, que solo puede consultar el listado y el detalle de las ventas.

### Reintento de una venta sin duplicarla

**CA-19. Dado que** la pantalla vuelve a enviar un pedido de venta porque se cortó la conexión antes de recibir la respuesta.
**Cuando** el pedido llega con la misma clave de operación que una venta ya registrada.
**Entonces** el sistema devuelve esa venta y no crea otra ni descuenta el stock por segunda vez, incluso si los dos pedidos llegan al mismo tiempo.

### Venta con la caja abierta

**CA-20. Dado que** no hay una caja abierta.
**Cuando** se intenta registrar una venta.
**Entonces** el sistema la rechaza sin descontar stock y pide abrir la caja primero; solo puede haber una caja abierta a la vez.

### Consulta del historial de ventas

**CA-21. Dado que** existen ventas registradas en distintos días.
**Cuando** cualquiera de los tres roles pide el listado sin fechas, con un día o con un rango de fechas, y opcionalmente solo las confirmadas o solo las anuladas.
**Entonces** el sistema muestra las ventas de ese período, de la más reciente a la más antigua y con el día cortado en hora de Argentina, y permite abrir el detalle de cada una con sus líneas, lotes y precios.

### Anulación de una venta

**CA-22. Dado que** una venta confirmada se cargó por error o el cliente se arrepiente, el mismo día o en otra fecha.
**Cuando** el auxiliar de farmacia o el farmacéutico/a la anula.
**Entonces** la venta pasa a anulada y queda registrado quién la anuló y cuándo, sin borrarla del historial; las unidades vuelven a los lotes de los que salieron, la venta no puede anularse de nuevo y deja de contarse en el cierre de caja.

### Cierre de caja diario

**CA-23. Dado que** finalizó la jornada de ventas.
**Cuando** el empleado que cierra la caja declara el monto contado físicamente.
**Entonces** el sistema calcula el monto esperado (ventas de la jornada y movimientos manuales de ingreso o retiro), muestra la diferencia entre el monto declarado y el calculado, y presenta el consolidado de ventas por tipo (mostrador / con cobertura) y por medio de pago (efectivo, tarjeta de crédito, tarjeta de débito, transferencia y QR), sin necesidad de cruzar planillas manualmente.

### Ingresos y retiros manuales de efectivo

**CA-24. Dado que** la caja está abierta.
**Cuando** el auxiliar de farmacia o el farmacéutico/a registra un ingreso o un retiro de efectivo con su motivo (por ejemplo, el cambio para el mostrador o la devolución del dinero de una venta anulada).
**Entonces** el sistema lo guarda en esa caja con quién lo hizo y a qué hora, y lo suma o lo resta del efectivo esperado; si no hay una caja abierta, lo rechaza, y el dueño/gerente no puede registrarlos.

### Consolidado de una caja

**CA-25. Dado que** una caja tiene ventas y movimientos manuales.
**Cuando** cualquiera de los tres roles consulta su consolidado, estando la caja abierta o ya cerrada.
**Entonces** el sistema muestra las ventas confirmadas (las anuladas no cuentan) por tipo y por medio de pago, los ingresos y los retiros, y el efectivo esperado: el fondo de apertura más lo cobrado en efectivo más los ingresos menos los retiros, sin contar lo cobrado con tarjeta, transferencia o QR.

### Cierre de caja con diferencia

**CA-26. Dado que** el empleado contó el efectivo que hay en la caja.
**Cuando** el auxiliar de farmacia o el farmacéutico/a, sea o no quien la abrió, declara el monto contado y cierra la caja.
**Entonces** el sistema guarda quién la cerró, cuándo, el monto declarado, el esperado y la diferencia (positiva si sobra efectivo y negativa si falta), muestra el consolidado final, y no permite registrar más ventas ni movimientos en esa caja hasta abrir otra; el dueño/gerente no puede cerrarla.

### Historial de cierres por día

**CA-27. Dado que** existen cajas cerradas en distintos días.
**Cuando** cualquiera de los tres roles pide el historial sin fechas, con un día o con un rango de fechas.
**Entonces** el sistema lista las cajas cerradas de ese período, de la más reciente a la más antigua, con quién abrió, quién cerró y la diferencia de cada una, y permite ver el consolidado de cualquiera de ellas.

### Reportes históricos

**CA-28. Dado que** existen ventas registradas en distintos períodos.
**Cuando** el dueño/a o gerente filtra por día, mes o período.
**Entonces** el sistema muestra la cantidad de tickets por producto y los porcentajes de facturación correspondientes.

### Importes y ventas que cuentan en los reportes

**CA-29. Dado que** una venta se hizo con un precio que después cambió, o con cobertura de obra social, o fue anulada.
**Cuando** el dueño/a o gerente consulta un reporte.
**Entonces** el sistema calcula los importes con el precio final al que se vendió cada producto (que incluye el IVA en los productos gravados y no lo lleva en los exentos, como los medicamentos, y sin descontar lo que cubrió la obra social), no con el precio actual, y no cuenta las ventas anuladas.

### Períodos de los reportes en hora de Argentina

**CA-30. Dado que** una venta se hizo cerca de la medianoche, por ejemplo a las 23:30 del último día del mes.
**Cuando** el dueño/a o gerente consulta el reporte de ese día o de ese mes.
**Entonces** la venta figura en el día y el mes en que se hizo según la hora de Argentina, y no en el siguiente; sin fechas, el reporte muestra las ventas de hoy.

### Quién consulta los reportes

**CA-31. Dado que** el auxiliar de farmacia, el farmacéutico/a y el dueño/gerente tienen cada uno su usuario.
**Cuando** intentan consultar un reporte.
**Entonces** el sistema se lo permite solo al dueño/gerente y se lo rechaza al auxiliar y al farmacéutico.

### Inicio de sesión y acceso al sistema

**CA-32. Dado que** un empleado tiene un usuario activo con su contraseña.
**Cuando** inicia sesión con su nombre de usuario y su contraseña.
**Entonces** el sistema le da acceso con un token de 60 minutos y las funciones de su rol, si el usuario no existe o la contraseña es incorrecta, responde con el mismo mensaje de error para no revelar qué usuarios existen, y si el empleado fue dado de baja, no lo deja ingresar.

**CA-33. Dado que** el empleado ingresa con una contraseña que eligió otra persona (alta nueva o reseteo hecho por el dueño).
**Cuando** inicia sesión.
**Entonces** el sistema le exige cambiarla antes de usar cualquier otra función, y la nueva contraseña debe tener al menos 8 caracteres y ser distinta de la anterior.

### Usuarios, roles y responsabilidad individual

**CA-34. Dado que** cada empleado tiene un usuario propio con un rol asignado (auxiliar de farmacia/cajero/personal de mostrador, farmacéutico/a o dueño/gerente).
**Cuando** registra una venta.
**Entonces** la venta queda vinculada a ese empleado, y el sistema limita las funciones disponibles según su rol.

## Justificación de lo que queda fuera de esta versión

- **Integración con validadores formales de obras sociales (IMED/Farmalink, las plataformas de los colegios de farmacéuticos y los propios de obras sociales grandes).** Requeriría que la farmacia esté habilitada y tenga convenio con cada entidad, y las entidades locales o gremiales que motivan este proyecto, en general, no están integradas a esos validadores. Además, no se encontró un servicio público al que se pueda acceder, sin ser farmacia habilitada ni farmacéutico/a, para validar coberturas de obras sociales locales o gremiales: los programas comerciales de gestión de farmacia incluyen los validadores como un servicio aparte (ver supuestos en [Análisis de Riesgos, Supuestos y Restricciones](./01-analisis-riesgos-supuestos-restricciones.md)). El diseño queda preparado para incorporar validadores a futuro (ver [Decisiones de Arquitectura](./04-decisiones-de-arquitectura.md#diseño-extensible-patrón-strategy-y-extensiones-futuras)).
- **Vademécum y planes de cada obra social.** En la práctica, cada entidad cubre una nómina de medicamentos (su vademécum), que puede cambiar según el plan del afiliado, por ejemplo materno infantil o ambulatorio, cada uno con sus propios porcentajes (ver [OSUNL](https://www.osunl.org.ar/cobertura/buscadores/medicamentos/) y [OSPICA](https://www.ospica.org.ar/pmo/)); la Cámara de Farmacias de la Provincia de Córdoba publica [más de cuarenta vademécums descargables](https://www.camaracba.org.ar/vademecums/), uno por entidad. El sistema modela un porcentaje por obra social y por categoría de medicamento, y supone que todo medicamento de la categoría está cubierto. Es una decisión de alcance que se planteó desde la propuesta inicial al tutor, un descuento configurable por obra social que luego se afinó por categoría de medicamento a partir de los pisos del PMO, y una simplificación deliberada de la metodología: la categoría ya captura el piso del PMO y lo que cada entidad mejora, y cargar el vademécum completo de cada obra social no entraba en el plazo ni en el alcance del proyecto. Queda como extensión futura posible: la cobertura por vademécum y por plan, que entraría como una estrategia nueva del motor de cobertura sin tocar el resto (ver [Decisiones de Arquitectura](./04-decisiones-de-arquitectura.md#diseño-extensible-patrón-strategy-y-extensiones-futuras)).
- **Precio de referencia.** Algunas entidades calculan su porcentaje sobre un precio de referencia acordado, por ejemplo con el Colegio de Farmacéuticos ([OSUNL](https://www.osunl.org.ar/cobertura/buscadores/medicamentos/)), o sobre el precio de venta que fija el propio programa ([PAMI](https://www.pami.org.ar/medicamentos)), y no sobre el precio de la farmacia. El sistema aplica el porcentaje al precio de lista del producto: es una aproximación razonable para las obras sociales locales y gremiales que motivan el proyecto, y puede diferir del monto exacto cuando la entidad usa un precio de referencia. Queda como extensión futura posible, también como una estrategia nueva del motor de cobertura.
- **Planes especiales con trámite previo.** Las coberturas específicas, por ejemplo de diabetes, oncología o materno infantil, pueden requerir una tramitación previa ante la obra social ([OSUNL](https://www.osunl.org.ar/cobertura/buscadores/medicamentos/)). El sistema controla que se haya verificado la receta, pero no gestiona esa autorización.
- **Catálogo completo de clases terapéuticas.** El catálogo inicial se simplificó a 18 clases comunes (analgésico, antibiótico, antihipertensivo, etc.), mientras que un vademécum real usa casi doscientas acciones farmacológicas distintas (el de OSPIM, publicado por la [Cámara de Farmacias de la Provincia de Córdoba](https://www.camaracba.org.ar/vademecums/), tiene 191). Por eso varias clases quedaron pendientes: los medicamentos que no encajan en ninguna de las 18, como la levotiroxina (terapéutica tiroidea), el baclofeno (antiespástico), los anticonvulsivos o los antineoplásicos hormonales, se cargan sin clase, algo que el modelo permite porque la clase es opcional. Ampliar el catálogo queda como extensión futura posible.
- **Tienda online y aplicación móvil.** El sistema es el software de gestión interna de la farmacia, no una herramienta de venta a clientes finales. La tienda online queda como extensión futura posible sobre el mismo backend (ver Decisiones de Arquitectura).
- **Modo offline.** Se documenta como riesgo aceptado y como extensión futura (ver Análisis de Riesgos, Supuestos y Restricciones, y Decisiones de Arquitectura).
- **Facturación electrónica / integración con ARCA.** Ver la restricción legal/normativa en Análisis de Riesgos, Supuestos y Restricciones.
- **Integración con hardware específico y gestión de compras a proveedores.** Quedan fuera como parte de la reducción activa del alcance para llegar a los plazos de la cátedra (ver Análisis de Riesgos, Supuestos y Restricciones).
- **Trazabilidad detallada de ajustes manuales de stock.** Se permite corregir directamente la cantidad de un lote desde la pantalla de stock (por ejemplo, ante rotura o error de carga), pero sin un registro histórico dedicado de quién hizo el ajuste, cuándo y por qué motivo. Queda como extensión futura posible.

## Criterio de éxito del proyecto

El proyecto se considera exitoso si, al finalizar el desarrollo, el sistema permite completar el circuito completo descripto en el problema (desde la venta de mostrador o con cobertura, hasta el cierre de caja) sin recurrir a cálculo manual de copagos ni a planillas, respetando el alcance definido y las restricciones de tiempo establecidas por la cátedra (ver [Análisis de Riesgos, Supuestos y Restricciones](./01-analisis-riesgos-supuestos-restricciones.md)).

## Cierre: definición de terminado y deuda técnica

**Definición de terminado.** Es la lista técnica interna que se usó para dar el desarrollo por terminado (la Definition of Done de la cátedra de Gestión de Desarrollo de Software). Su estado al 04/12/2026:

| Condición | Estado |
|---|---|
| Las pruebas automáticas del backend pasan (178) | Cumplida |
| Los módulos cumplen sus criterios de aceptación | Cumplida según las pruebas automáticas y las pruebas contra la API; falta la comprobación manual, paso a paso, de las reglas críticas |
| Backend y base de datos desplegados en la nube | Cumplida (01/12/2026) |
| Instalador de escritorio conectado al backend desplegado | Cumplida |
| README y documentación coherentes con el sistema | Cumplida (revisada el 04/12/2026) |
| Informe final y video | Pendiente |

**Prueba de aceptación con usuarios.** No se hizo con usuarios reales de una farmacia: las pruebas las hizo el equipo. Es el paso que falta antes de una puesta en producción real, y se haría con una farmacéutica usando los criterios de aceptación de este documento.

**Deuda técnica y límites conocidos.** Cada punto está decidido y justificado en su lugar; acá se reúnen:
- Los ajustes manuales de stock no dejan registro histórico (ver [Justificación](#justificación-de-lo-que-queda-fuera-de-esta-versión)).
- Al anular una venta, las unidades vuelven al lote de origen aunque ya estuviera retirado o vencido; en ese caso no cuentan como stock vendible (ver [Decisiones de Arquitectura](./04-decisiones-de-arquitectura.md#ventas-y-caja-módulo-3)).
- La cobertura se define por categoría y no por vademécum, plan o precio de referencia.
- No hay modo offline: sin conexión a internet el sistema no se puede usar.
- La nube usa planes gratuitos (el servicio duerme y la base se pausa por inactividad) y el backend no se despliega solo: hace falta un Manual Deploy.
- El instalador de Windows no está firmado y muestra un aviso en la primera instalación.
- Las pruebas automáticas corren sobre SQLite, que no ejercita el bloqueo de filas; el comportamiento con dos operaciones a la vez se comprobó aparte contra PostgreSQL, sin una prueba automática permanente.
