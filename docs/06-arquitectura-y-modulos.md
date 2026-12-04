# Arquitectura Interna y Módulos

**Proyecto:** Sistema de Gestión de Ventas y Cobertura para Farmacia de Pueblo  
**Equipo:** Esper, Amira · Dugo, Nahuel

Este documento explica cómo está organizado el sistema por dentro: qué partes tiene, qué hace cada una, cómo se comunican y por qué se separaron así. Responde a los puntos 1 y 2 de la revisión de la segunda entrega (ver [Correcciones solicitadas en la segunda entrega](./04-decisiones-de-arquitectura.md#correcciones-solicitadas-en-la-segunda-entrega)). Las decisiones técnicas con sus alternativas descartadas están en [Decisiones de Arquitectura](./04-decisiones-de-arquitectura.md), y el modelo de datos en [Diseño de la Base de Datos](./05-diseno-de-base-de-datos.md).

## Arquitectura general

El sistema tiene tres partes que corren en lugares distintos y se comunican siempre en el mismo sentido: la pantalla le pide cosas al backend, y el backend es el único que habla con la base de datos.

```mermaid
flowchart LR
    A["Aplicación de escritorio<br/>React + TypeScript dentro de Electron<br/>(en la PC del mostrador)"]
    B["API<br/>Python + FastAPI<br/>(Render)"]
    C[("Base de datos<br/>PostgreSQL<br/>(Supabase)")]
    A -- "pedidos HTTPS en JSON<br/>con el token del usuario" --> B
    B -- "consultas SQL" --> C
```

- **La aplicación de escritorio** es lo que usa el personal de la farmacia. Muestra las pantallas, arma los pedidos y muestra las respuestas, pero no toma decisiones de negocio: no calcula el copago ni decide si hay stock. Si lo hiciera, dos puestos de trabajo podrían llegar a resultados distintos.
- **La API** es donde viven todas las reglas: quién puede hacer qué, cómo se calcula un copago, de qué lote sale cada unidad vendida, cuándo se puede cerrar una caja. Al estar en un solo lugar, cualquier pantalla que se agregue después (por ejemplo, una versión web) recibe las mismas reglas sin reescribirlas.
- **La base de datos** guarda la información y, además, hace cumplir las reglas que no pueden fallar nunca, aunque haya dos pedidos al mismo tiempo: que no haya dos cajas abiertas, que no se repita un número de comprobante o un número de lote, que un mismo pedido de venta no se registre dos veces.

Por qué es de escritorio y no web, y qué pasa si se corta internet, está explicado en [Decisiones de Arquitectura](./04-decisiones-de-arquitectura.md#por-qué-aplicación-de-escritorio-y-por-qué-electron).

## Arquitectura interna del backend

El backend está organizado **en capas por responsabilidad**, y dentro de cada capa **en un archivo por tema del negocio** (productos, ventas, caja, etc.). Cada capa tiene una sola tarea, y un pedido las atraviesa siempre en el mismo orden:

```mermaid
flowchart TB
    P["Pedido HTTP"] --> R
    subgraph Capas
        R["routers/<br/>recibe el pedido, controla el token y el rol,<br/>traduce errores a códigos HTTP"]
        E["schemas_*.py<br/>valida la forma de lo que entra<br/>y define lo que sale"]
        S["servicios/<br/>reglas de negocio de los módulos complejos"]
        M["models.py<br/>las tablas de la base como clases"]
    end
    R --> E
    R --> S
    S --> M
    R --> M
    M --> DB[("PostgreSQL")]
    T["Piezas transversales:<br/>dependencias.py, security.py, roles.py,<br/>comun.py, fechas.py, fefo.py, db.py, cors.py"] -.-> R
    T -.-> S
```

**`main.py`: el arranque.** Solo crea la aplicación, configura qué orígenes pueden llamarla (CORS) y registra los routers. No tiene ninguna regla de negocio. Al principio del proyecto los endpoints estaban todos en este archivo, y a medida que crecía se volvía difícil encontrar algo y era fácil que un cambio rompiera otra parte. Por eso, en el Módulo 2, se movió cada tema a su router.

**`routers/`: la capa web.** Hay un router por tema (16 en total: `auth`, `empleados`, `productos`, `lotes`, `ventas`, `caja`, `reportes`, etc.). Cada uno define las direcciones de la API, por ejemplo `POST /ventas`, y se ocupa de tres cosas: comprobar quién hace el pedido y si su rol lo permite, pasarle los datos a quien corresponda, y convertir el resultado en una respuesta HTTP. Cuando algo sale mal, es el router el que decide el código: 404 si no existe, 409 si choca con el estado actual (por ejemplo, vender sin caja abierta) o 422 si los datos no tienen sentido.

**`schemas_*.py`: lo que entra y lo que sale.** Describen la forma de cada pedido y de cada respuesta. Además de controlar tipos, validan las reglas que se pueden comprobar mirando solo el pedido, antes de tocar la base. Por ejemplo, una venta con obra social que no trae el cliente o no tiene la receta verificada se rechaza acá, con 422. Separar lo que entra de lo que se guarda permite, por ejemplo, que la API nunca devuelva el hash de una contraseña, aunque esté en la tabla.

**`servicios/`: las reglas de negocio.** Acá está la lógica de los módulos donde una operación involucra varias tablas y varias reglas a la vez: `ventas.py`, `caja.py`, `copago.py` (el motor de cobertura), `copago_venta.py` (el cálculo del copago de una venta concreta), `reportes.py` y `base_ventas.py` (lo que comparten la venta y el copago). Los servicios no saben nada de HTTP: reciben datos, aplican reglas y devuelven un resultado o un error del negocio, como "no hay caja abierta" o "stock insuficiente". Eso permite probarlos con pruebas automáticas sin levantar la API. Los módulos más simples, como el alta y la edición de productos o laboratorios, no tienen servicio: su lógica es corta y vive en el router. Se decidió así para no agregar un archivo intermedio que solo pasara datos de un lado a otro.

**`models.py`: las tablas.** Cada clase representa una tabla de la base (`Venta`, `Lote`, `Caja`, etc.) con SQLModel, de modo que el resto del código trabaja con objetos de Python en lugar de escribir SQL a mano.

**Piezas transversales.** Son archivos que usan varios módulos y que, por eso, están una sola vez:

| Archivo | Qué hace |
|---|---|
| `dependencias.py` | Lee el token de cada pedido y verifica el rol (`requiere_rol`). Si falta el token responde 401; si el rol no alcanza, 403 |
| `security.py` | Crea y lee los tokens JWT y guarda las contraseñas con hash (Argon2) |
| `roles.py` | Define los tres roles y los grupos que se repiten (por ejemplo, quiénes pueden vender), para cambiar un permiso en un solo lugar |
| `comun.py` | Funciones que usan casi todos los routers: buscar por id con 404, guardar con 409 si hay un duplicado |
| `fechas.py` | Guarda todo en UTC y convierte a hora de Argentina lo que se muestra o se corta por día |
| `fefo.py` | Elige de qué lotes sale cada unidad vendida: primero los que vencen antes |
| `db.py` y `cors.py` | La conexión a la base y la lista de orígenes permitidos |

**Por qué capas por responsabilidad.** Cada capa cambia por motivos distintos: la forma de la API cambia si cambia la pantalla, las reglas cambian si cambia el negocio, y los modelos cambian si cambia la base. Tenerlas separadas hace que un cambio en una no obligue a tocar las otras, y que las reglas, que son lo más delicado del sistema, se puedan probar solas. Dentro de cada capa, los archivos se agrupan por tema del negocio, de modo que todo lo de la caja, por ejemplo, está en `routers/caja.py`, `servicios/caja.py` y `schemas_caja.py`. Se descartó poner las reglas dentro de los routers, porque la lógica más compleja quedaría mezclada con la capa web y no se podría probar sin levantar la API. La separación en routers, servicios y esquemas es la que se vio en la cátedra de Programación IV (ver [Decisiones de Arquitectura](./04-decisiones-de-arquitectura.md#tecnologías)).

## Módulos del sistema

El sistema se divide en siete módulos. Son los mismos del cronograma y del tablero de Trello, donde cada uno tiene sus tareas de Backend, Frontend y Conexión.

| Módulo | Qué resuelve | Dónde está en el backend | Quién lo usa |
|---|---|---|---|
| **1. Usuarios y autenticación** | Inicio de sesión, cambio de contraseña, alta y baja de empleados, y los permisos de cada rol | `routers/auth.py`, `routers/empleados.py`, `security.py`, `dependencias.py`, `roles.py` | Todos inician sesión; el dueño gestiona los empleados |
| **2. Productos, lotes y stock** | Catálogo de productos y medicamentos, lotes con su vencimiento, stock calculado a partir de los lotes, alertas de vencimiento y de stock bajo | `routers/productos.py`, `medicamentos.py`, `lotes.py`, `catalogos.py`, `laboratorios.py`, `principios_activos.py`, `alertas.py`, y `fefo.py` | El farmacéutico carga y corrige; todos consultan |
| **3. Ventas** | Registrar una venta de mostrador o con obra social, consultarlas y anularlas; buscar o dar de alta al cliente | `routers/ventas.py`, `routers/clientes.py`, `servicios/ventas.py`, `servicios/base_ventas.py` | El auxiliar y el farmacéutico venden; el dueño consulta |
| **4. Cobertura y copago** | Obras sociales, reglas de cobertura por categoría de medicamento y el cálculo del copago | `routers/obras_sociales.py`, `reglas_cobertura.py`, `copago.py`, `servicios/copago.py`, `servicios/copago_venta.py` | El farmacéutico configura; el cálculo se usa en cada venta con obra social |
| **5. Caja** | Abrir la caja, ingresos y retiros de efectivo, consolidado por tipo de venta y medio de pago, cierre con arqueo e historial | `routers/caja.py`, `servicios/caja.py` | El auxiliar y el farmacéutico operan; el dueño consulta |
| **6. Reportes** | Ventas por producto en un período: tickets, unidades, importe y porcentaje de facturación | `routers/reportes.py`, `servicios/reportes.py` | Solo el dueño |
| **7. Empaquetado y despliegue** | Instalador de escritorio, despliegue de la API y de la base en la nube, creación de la base y del primer dueño | `Dockerfile`, `cors.py`, `crear_dueno.py`, `scripts/crear_base.sh` y `desktop/` | El equipo, para instalar y publicar el sistema |

## Cómo interactúan los módulos

Los módulos no se usan todos entre sí, y casi todas las dependencias van en un solo sentido. La excepción son las ventas y la caja, que se necesitan mutuamente. El diagrama muestra quién usa a quién (la flecha se lee "usa a"):

```mermaid
flowchart LR
    U["1. Usuarios y<br/>autenticación"]
    S["2. Productos,<br/>lotes y stock"]
    V["3. Ventas"]
    C["4. Cobertura<br/>y copago"]
    K["5. Caja"]
    R["6. Reportes"]
    V --> S
    V --> C
    V --> K
    C --> S
    K --> V
    R --> V
    S -.-> U
    V -.-> U
    C -.-> U
    K -.-> U
    R -.-> U
```

- **Usuarios y autenticación** está debajo de todos (líneas punteadas): cada pedido pasa por él para saber quién lo hace y si su rol lo permite. Además, cada venta, cada apertura y cada cierre de caja guardan qué empleado los hizo.
- **Ventas** es el centro. Para registrar una venta usa otros tres módulos: **stock**, para descontar las unidades de los lotes que vencen primero; **cobertura**, para calcular cuánto cubre la obra social y cuánto paga el cliente; y **caja**, porque solo se puede vender con una caja abierta, y la venta queda asociada a esa caja.
- **Cobertura** usa a **stock** para saber a qué categoría de medicamento pertenece cada producto, que es lo que define el porcentaje que cubre la obra social.
- **Caja** lee las **ventas** para armar el consolidado y el arqueo: suma lo vendido por tipo y por medio de pago, y lo compara con el efectivo contado.
- **Reportes** solo lee las **ventas** ya registradas. Ningún otro módulo depende de él.

El **módulo 7** no aparece en el diagrama porque no participa en el funcionamiento diario: es lo que permite instalar y publicar el resto.

### Proceso crítico: una venta con obra social

Es el proceso que mejor muestra cómo interactúan los módulos, porque una sola venta pasa por casi todos. El diagrama muestra el recorrido de una venta que sale bien. Los pasos numerados se explican debajo.

```mermaid
sequenceDiagram
    autonumber
    actor E as Empleado
    participant P as Pantalla de ventas
    participant R as routers/ventas.py
    participant V as servicios/ventas.py
    participant K as servicios/caja.py
    participant C as servicios/copago_venta.py
    participant F as fefo.py
    participant DB as Base de datos

    E->>P: Carga productos, obra social, cliente y confirma la receta
    P->>R: POST /copago/calcular (vista previa, opcional)
    R-->>P: Cobertura y total a pagar
    E->>P: Elige el medio de pago y confirma
    P->>R: POST /ventas con token y clave_operacion
    R->>R: Token y rol (auxiliar o farmacéutico)<br/>y forma del pedido (cliente y receta)
    R->>V: crear_venta(...)
    V->>DB: ¿Ya existe una venta con esta clave_operacion?
    V->>K: ¿Hay una caja abierta?
    K->>DB: Busca la caja y la marca mientras dura la venta
    V->>C: Calcular el copago de las líneas
    C->>DB: Obra social, categoría de cada producto y reglas
    C-->>V: Cobertura y total a pagar
    V->>F: Descontar stock de cada producto
    F->>DB: Lotes vigentes por vencimiento, bloqueados
    F-->>V: De qué lotes salió cada unidad
    V->>DB: Número de comprobante, venta y detalle por lote
    V->>DB: Confirma todo junto (commit)
    V-->>R: Venta registrada
    R-->>P: 201 con la venta
    P-->>E: Comprobante y total cobrado
```

1. **Vista previa (pasos 1 a 3).** Antes de confirmar, la pantalla puede pedir el cálculo del copago sin guardar nada (`POST /copago/calcular`), para que el empleado vea cuánto cubre la obra social y cuánto paga el cliente. Usa exactamente el mismo cálculo que la venta, así que lo que se muestra es lo que después se cobra.
2. **Quién vende y si el pedido tiene sentido (pasos 5 y 6).** El router comprueba el token y que el rol sea auxiliar o farmacéutico; el dueño puede consultar ventas, pero no vender. El esquema controla que una venta con obra social traiga el cliente y la receta verificada.
3. **Que no se registre dos veces (paso 8).** Cada pedido trae una `clave_operacion` única que genera la pantalla. Si se corta la conexión y la pantalla reintenta, el backend encuentra la venta ya registrada y la devuelve, en lugar de crear otra y descontar el stock dos veces.
4. **La caja (pasos 9 y 10).** Sin caja abierta no se vende. La venta toma una marca sobre la caja mientras dura, para que, si llega un cierre al mismo tiempo, la venta quede contada en el arqueo o se rechace, pero nunca registrada en una caja ya cerrada.
5. **El copago (pasos 11 a 13).** Se busca la obra social, la categoría de cada medicamento y la regla de la obra social para esa categoría; el motor calcula la cobertura línea por línea. Si un producto no tiene regla, se cobra completo.
6. **El stock (pasos 14 a 16).** Cada producto se descuenta de los lotes que vencen primero (FEFO). Los lotes quedan bloqueados mientras dura la venta, para que dos ventas simultáneas no usen las mismas unidades.
7. **Todo o nada (pasos 17 y 18).** El número de comprobante sale de una secuencia de la base, para que no se repita. La venta, su detalle por lote, la cobertura y el descuento de stock se confirman juntos: si algo falla en el medio, no queda nada a medias.

**Qué pasa cuando algo sale mal.** La venta se corta en el primer problema y no se guarda nada:

| Situación | Respuesta |
|---|---|
| Sin token o token vencido | 401 |
| El rol no puede vender (el dueño) | 403 |
| Venta con obra social sin cliente o sin receta verificada | 422 |
| No hay caja abierta | 409, "No hay una caja abierta: abrila antes de vender" |
| El cliente o la obra social no existen | 404 |
| La obra social o un producto están dados de baja | 409 |
| No alcanza el stock de un producto | 409, indicando cuánto se pidió y cuánto hay |
| El mismo pedido llega dos veces | 200 con la venta ya registrada, sin duplicarla |

### Proceso crítico: el inicio de sesión

El inicio de sesión es el otro proceso que atraviesa las tres partes del sistema. De él sale el token que identifica al usuario y su rol en todos los pedidos que hace después.

```mermaid
sequenceDiagram
    autonumber
    actor E as Empleado
    participant P as Pantalla de login
    participant R as routers/auth.py
    participant DB as Base de datos

    E->>P: Usuario y contraseña
    P->>R: POST /auth/login {nombre_usuario, contrasena}
    R->>DB: Busca el usuario
    R->>R: Compara la contraseña con el hash
    R->>DB: Busca el empleado y su rol
    R->>R: ¿Usuario y empleado activos?
    R->>DB: Guarda la fecha del último ingreso
    R->>R: Crea el token (usuario, rol, cambio pendiente, vence en 60 min)
    R-->>P: {token, nombre, rol, debe_cambiar_contrasena}
    alt Tiene que cambiar la contraseña
        P-->>E: Pantalla de cambio de contraseña obligatorio
    else Puede seguir
        P-->>E: Menú según su rol
    end
```

- **Un único mensaje de error.** Si el usuario no existe, la contraseña es incorrecta o el empleado está dado de baja, la respuesta es la misma: 401, "Usuario o contraseña incorrectos". Así no se revela si una cuenta existe.
- **La contraseña nunca se guarda tal cual.** En la base solo está su hash; al iniciar sesión se compara la contraseña escrita contra ese hash.
- **El rol viene del empleado.** El usuario no tiene un rol propio: se toma del empleado al iniciar sesión y viaja dentro del token, para que cada pedido no tenga que consultar la base.
- **Cambio de contraseña obligatorio.** Cuando el dueño da de alta a un empleado o le cambia la contraseña, ese empleado tiene que elegir una nueva en su primer ingreso. Mientras no lo haga, el token solo sirve para cambiarla: cualquier otro pedido responde 403.
- **El menú oculta, el backend protege.** La pantalla muestra solo las opciones del rol, pero la protección real está en el backend: cada endpoint vuelve a comprobar el token y el rol.
- **Límite aceptado.** Un token ya emitido sigue valiendo hasta que vence, como máximo 60 minutos, aunque el empleado se dé de baja en ese rato. Es el costo de no consultar la base en cada pedido; el login y la renovación del token sí rechazan a los inactivos.

## Por qué esta separación

**Sigue el circuito real del mostrador.** Cada módulo corresponde a una parte del trabajo diario de la farmacia: el empleado entra al sistema (usuarios), atiende con lo que hay en las góndolas (stock), vende (ventas), aplica la obra social (cobertura), cobra y cierra el día (caja), y el dueño mira cómo le fue (reportes). Así, cada módulo se puede explicar con el lenguaje del negocio, y cada regla tiene un lugar evidente donde buscarla.

**Casi todas las dependencias van en un solo sentido.** Ventas usa stock, cobertura y caja; reportes solo lee las ventas, y nadie depende de reportes. La excepción son las ventas y la caja: la venta necesita una caja abierta, y la caja suma las ventas para el arqueo. Pero la caja solo lee los datos de las ventas, no usa su lógica, así que no se forma un ciclo entre los módulos. Eso permitió desarrollar los módulos en orden, cada uno sobre los anteriores ya probados, y fue lo que hizo posible el plan ante atrasos de [Análisis de Riesgos](./01-analisis-riesgos-supuestos-restricciones.md#riesgos-identificados): Reportes se podía recortar sin romper nada, porque ningún otro módulo lo necesita.

**La cobertura está separada de la venta.** El cálculo del copago podría haber quedado dentro de ventas, pero se lo separó por dos motivos. Primero, se necesita antes de vender, para mostrarle al cliente cuánto va a pagar sin registrar nada. Segundo, es la parte que más puede cambiar: hoy aplica reglas cargadas a mano, y está construido para sumar a futuro otras formas de calcular (un validador externo, un monto fijo en lugar de un porcentaje) sin tocar la venta. Cómo está hecho ese motor está en [Decisiones de Arquitectura](./04-decisiones-de-arquitectura.md#diseño-extensible-patrón-strategy-y-extensiones-futuras).

**La caja está separada de la venta.** Una venta dura segundos; una caja dura toda la jornada y tiene sus propias operaciones (ingresos, retiros, cierre) y su propio responsable. Juntarlas habría mezclado dos ciclos de vida distintos.

**Cada módulo es una unidad de trabajo del equipo.** En el tablero de Trello cada módulo tiene sus tarjetas de Backend, Frontend y Conexión, lo que permitió repartir el trabajo y saber en todo momento qué estaba terminado.

**Alternativa descartada: separar solo por capa técnica.** Se podría haber organizado el sistema solo en "frontend", "backend" y "base", sin módulos. Se descartó porque el trabajo y las reglas del negocio no se reparten así: una regla como "no se vende sin caja abierta" atraviesa las tres capas, y sin módulos no habría un lugar claro donde documentarla, probarla y seguir su avance.
