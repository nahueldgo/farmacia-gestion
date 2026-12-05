# Sistema de Gestión de Ventas y Cobertura para Farmacia de Pueblo

**Repositorio:** https://github.com/nahueldgo/farmacia-gestion

**Tablero de gestión (Trello):** https://trello.com/b/xqg3934a/sistema-gestion-farmacia-tfi

**Sistema desplegado:** https://farmacia-gestion.onrender.com (documentación de la API en `/docs`)

**Informe final:** agregar link.

**Video:** agregar link.

**Encuesta a farmacias (registro de resultados):** https://drive.google.com/file/d/1SGe1wZpEmh-ReK-OmC6xj5myoxuoY6mP/view?usp=sharing

**Integrantes:**
- Esper, Amira Yasmin Elizabeth
- Dugo, Nahuel Lucas

**Tutor:** Fonzo, Santiago

---

## Descripción del proyecto

Este proyecto parte de una situación simulada, planteada a partir de cómo trabaja una farmacia de un pueblo pequeño. Para contrastar el problema se hizo una encuesta a farmacias (13 respuestas), que lo valida en parte; los resultados están en el registro de la encuesta.

**Problema:** La farmacia del caso es una farmacia pequeña que no cuenta con un sistema para gestionar sus ventas, las coberturas de las obras sociales y el stock. La misma atiende a pacientes con obras sociales, mutuales y gremios locales que, en general, no están conectados a validadores formales (plataformas que comprueban en el momento qué cubre cada obra social). Por eso el descuento y el copago (la parte del precio que paga el paciente cuando su obra social cubre un porcentaje) se calculan a mano y, al cerrar el día, la caja se arma cruzando ventas, descuentos y medios de pago. Esto provoca pérdida de ventas evitables, diferencias de caja y una doble carga administrativa.

**Solución:** Como solución, se propone un sistema de gestión para uso interno de la farmacia, que se usa como aplicación de escritorio y tiene el backend y la base de datos en la nube. Lo usan tres perfiles: auxiliar, farmacéutico/a y dueño/a. Registra las ventas de mostrador y con cobertura, calcula el copago con reglas configurables por obra social y categoría de medicamento, controla el stock por lotes y vencimientos y automatiza el cierre de caja.

**Alcance:** Incluye ventas de mostrador y con cobertura (con anulación, que devuelve el stock a los lotes), reglas de cobertura configurables, cálculo automático del copago, medios de pago, cierre de caja, stock con lotes y vencimientos, reportes históricos y usuarios con roles. No incluye integración con validadores formales, tienda online, modo offline, hardware específico, facturación electrónica, compras a proveedores ni aplicación móvil.

El problema, la solución, los objetivos, el alcance con su justificación y el plan de trabajo están en [Gestión del Alcance](./docs/03-gestion-alcance.md).

---

## Tecnologías

| Componente | Tecnología |
|---|---|
| Frontend | React + TypeScript + Vite (estilos en CSS propio) |
| Empaquetamiento escritorio | Electron |
| Backend | Python + FastAPI |
| Base de datos | PostgreSQL |
| Autenticación | JWT |
| Contenedores | Docker + Docker Compose |
| Despliegue backend | Render |
| Despliegue base de datos | Supabase |
| Control de versiones | Git / GitHub |
| Gestión del proyecto | Trello |
| Otras herramientas | Postman, Draw.io, UML |

El porqué de Electron y de Docker Compose está en [Decisiones de Arquitectura](./docs/04-decisiones-de-arquitectura.md#tecnologías).

---

## Documentación

Este README es una introducción al repositorio. El detalle está en la documentación de `/docs`, donde cada tema tiene su lugar:

- [Análisis de Riesgos, Supuestos y Restricciones](./docs/01-analisis-riesgos-supuestos-restricciones.md): impacto estimado y resultados de la encuesta, análisis de la competencia, análisis de viabilidad (tiempo, técnica, dominio), riesgos con su mitigación, supuestos y restricciones.
- [Gestión de Interesados (Stakeholders)](./docs/02-gestion-interesados.md): quiénes usan el sistema, quiénes validaron el problema y cómo se gestiona la comunicación con cada uno.
- [Gestión del Alcance y Criterios de Aceptación](./docs/03-gestion-alcance.md): descripción del problema y de la solución, objetivos con la forma de comprobar cada uno, alcance, prioridad de los módulos (MoSCoW), plan de trabajo con su desvío, pisos del PMO, criterios de aceptación por módulo y justificación de lo que queda fuera.
- [Decisiones de Arquitectura y Respuesta a las Revisiones](./docs/04-decisiones-de-arquitectura.md): decisiones técnicas con sus alternativas, el porqué de las tecnologías, la encuesta, el diseño extensible y cómo se resolvió cada punto de las revisiones del tutor.
- [Diseño de la Base de Datos: Decisiones y Justificaciones](./docs/05-diseno-de-base-de-datos.md): modelo relacional, diagrama de la base con los tipos de cada columna y justificación de cada entidad.
- [Arquitectura Interna y Módulos](./docs/06-arquitectura-y-modulos.md): cómo está organizado el backend por capas, los siete módulos, cómo interactúan (con los diagramas de la venta con obra social y del inicio de sesión) y por qué se separaron así.

---

## Estructura del repositorio

```
/
├── frontend/          # Aplicación React + TypeScript + Vite (UI)
├── desktop/           # Empaquetado Electron (main process, builder config)
├── backend/           # API en FastAPI (Python)
├── database/          # Scripts DDL/DML, migraciones, esquemas PostgreSQL
├── scripts/           # Script de bash que crea la base completa
├── docs/              # Documentación e informes de avance
├── docker-compose.yml # Orquestación de contenedores (backend, BD)
└── README.md
```

---

## Instalación y ejecución

**Requisitos previos:**
- Node.js v18+
- Python 3.11+
- Docker y Docker Compose
- PostgreSQL (o usar el contenedor incluido, no es necesario instalarlo manualmente)

### Backend + Base de datos (con Docker, opción recomendada)

```bash
git clone https://github.com/nahueldgo/farmacia-gestion
cd farmacia-gestion
cp .env.example .env    # en Windows: copy .env.example .env
docker-compose up --build
```

Editá el `.env` y reemplazá `SECRET_KEY` por una clave propia (por ejemplo, generada con `python -c "import secrets; print(secrets.token_hex(32))"`). El `.env` no se sube al repositorio.

Con el backend corriendo, cargá los usuarios de prueba en otra terminal:

```bash
docker-compose exec backend python seed.py
```

| Usuario | Contraseña | Rol |
|---|---|---|
| admin | admin1234 | farmaceutico |
| auxiliar | auxiliar1234 | auxiliar |
| dueno | dueno1234 | dueno |

Son solo para desarrollo. La API se puede probar en http://localhost:8000/docs.

### Datos de demostración (opcional)

Para probar el sistema con productos y obras sociales cargados:

```bash
docker-compose exec backend python seed_productos.py
```

Carga 30 medicamentos, 7 productos de perfumería, cuidado personal y otros, y 6 obras sociales con nombres inventados y sus porcentajes de cobertura, con lotes para probar las alertas de stock y vencimiento. Se puede correr varias veces sin duplicar nada y no crea usuarios. No forma parte del arranque de producción. Los precios de los medicamentos son aproximados y las fechas de los lotes se calculan desde el día de la carga.

### Frontend (modo desarrollo, en navegador)

```bash
cd frontend
npm install
npm run dev
```

### Aplicación de escritorio (Electron)

```bash
cd frontend
npm install
npm run build           # genera frontend/dist, que el instalador empaqueta
cd ../desktop
npm install
npm run electron:dev    # app de escritorio en desarrollo (necesita el frontend corriendo con npm run dev)
npm run electron:build  # genera el instalador de Windows en desktop/dist/
```

La dirección del backend se define con `VITE_API_URL` (ver `frontend/.env.example`) y queda fija al generar el build. El instalador no está firmado: en la primera instalación, Windows muestra un aviso de SmartScreen («Más información» y «Ejecutar de todas formas»).

### Backend manual (sin Docker)

```bash
cp .env.example .env    # variables de entorno (desde la raíz del repositorio)
cd backend
python -m venv venv
source venv/bin/activate  # En Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Sin Docker, el backend lee `DATABASE_URL` y `SECRET_KEY` de las variables de entorno del sistema (con Docker las define el `docker-compose.yml` a partir del `.env`), por lo que hay que definirlas antes de ejecutar `uvicorn`.

### Pruebas automáticas del backend

Las pruebas están en `backend/tests/` y usan `pytest`, que se instala aparte desde `backend/requirements-dev.txt` (las herramientas de desarrollo no forman parte de lo que se despliega). Con el backend corriendo en Docker:

```bash
docker-compose exec backend pip install -r requirements-dev.txt
docker-compose exec backend python -m pytest
```

La instalación hay que repetirla si se reconstruye el contenedor (`docker-compose up --build`). Sin Docker, desde `backend/` y con el entorno virtual activo: `pip install -r requirements-dev.txt` y `python -m pytest`.

---

## Despliegue

Versión en la nube, desplegada el 01/12/2026:

| Parte | Plataforma | Dirección |
|---|---|---|
| Backend (API) | Render, plan gratuito, región Virginia (US East), con el `Dockerfile` de `backend/` | https://farmacia-gestion.onrender.com (documentación interactiva en `/docs`) |
| Base de datos | Supabase (PostgreSQL), plan gratuito, región East US (North Virginia) | Conexión por el pooler de sesión. La dirección lleva la contraseña y no se guarda en el repositorio |
| Aplicación de escritorio | Instalador de Windows (Electron Builder) | Se genera con la dirección del backend de la nube |

El backend lee dos variables de entorno, cargadas en Render y no incluidas en el repositorio: `DATABASE_URL` (la dirección de la base, con `?sslmode=require`) y `SECRET_KEY`.

### Crear la base completa

Sobre una base vacía (por ejemplo, la de la nube), `scripts/crear_base.sh` ejecuta en orden todos los archivos de `database/` y deja las tablas y los datos iniciales. Si algo falla, no queda nada creado. En local no hace falta, porque Docker crea la base solo.

En Linux, con `psql` instalado, desde la raíz del repositorio:

```bash
bash scripts/crear_base.sh "URL_DE_LA_BASE"
```

En Windows, con Docker, desde PowerShell:

```powershell
docker run --rm -v "${PWD}:/repo:ro" postgres:16-alpine bash /repo/scripts/crear_base.sh "URL_DE_LA_BASE"
```

La dirección incluye la contraseña de la base: no se guarda en el repositorio.

### Primer usuario

En la nube no se cargan los usuarios de prueba. El primer dueño se crea una sola vez con `backend/crear_dueno.py`, con `DATABASE_URL` apuntando a la base de la nube. Después, el dueño crea al farmacéutico y al auxiliar desde la pantalla de Empleados.

### Instalador con la dirección de la nube

`frontend/.env.production` define `VITE_API_URL` con la dirección del backend. Con eso, `npm run build` en `frontend/` y después `npm run electron:build` en `desktop/` generan el instalador que se conecta a la nube.

### Subir un cambio del backend

El servicio se creó desde el repositorio público, sin despliegue automático. Después de subir cambios a `main`, en Render hay que elegir Manual Deploy y Deploy latest commit.

### Límites del plan gratuito

Render duerme el servicio tras 15 minutos sin uso, y el primer pedido puede tardar cerca de un minuto. Supabase pausa el proyecto tras una semana sin actividad y se restaura desde su panel. Las decisiones están en `docs/04`.
