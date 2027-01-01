[English](README.md) | **Español**

# Sonivay

**Aplicación web full-stack de mensajería instantánea privada.**

[**Abrir Sonivay**](https://sonivay.vercel.app/)

> MVP 0.5.0 · Desplegado en Vercel · Desarrollo activo

## Descripción

Sonivay es un proyecto de software inspirado en MSN y Windows Live Messenger. Busca recuperar una experiencia de comunicación cercana, ligera y centrada en el texto, con una identidad visual propia inspirada en Frutiger Aero. El MVP valida la comunicación entre usuarios autenticados desde redes independientes y la persistencia de sus conversaciones. La aplicación de escritorio y las mascotas interactivas pertenecen a etapas futuras.

## Funcionalidades

- Registro, inicio y cierre de sesión; cuentas y sesiones persistentes.
- Búsqueda de usuarios por prefijo y conversaciones privadas únicas por pareja.
- Mensajería bidireccional mediante WebSocket, con autor y hora asignados por el servidor.
- Historial de los últimos 200 mensajes por conversación, ordenado y deduplicado en el cliente.
- Reconexión automática y recuperación del historial; interfaz web adaptable a móviles.
- Formularios de acceso separados, confirmación de contraseña, avatares e icono SVG propio.

No se incluyen edición o eliminación de mensajes, archivos adjuntos, llamadas ni videollamadas en el MVP.

## Arquitectura

HTML, CSS y JavaScript nativo en el frontend; Node.js, Express, `ws` y `pg` en el backend. PostgreSQL (Neon) conserva cuentas, sesiones y mensajes. REST gestiona autenticación y consultas; WebSocket transmite eventos JSON. No se utiliza Redis.

```mermaid
flowchart LR
    A[Navegador A] <-->|HTTPS / WSS| V[Vercel]
    B[Navegador B] <-->|HTTPS / WSS| V
    V --> F[Frontend estático]
    V <--> N[Node.js / Express / ws]
    N <-->|SQL + LISTEN/NOTIFY| P[(Neon PostgreSQL)]
```

En producción, las instancias pueden coordinar eventos mediante PostgreSQL LISTEN/NOTIFY. Cada socket permanece en su instancia. La notificación contiene un identificador de mensaje; el backend recupera el registro persistido y lo distribuye a participantes autorizados. No constituye una cola durable ni garantiza entrega exactamente una vez.

| Ruta | Responsabilidad |
|---|---|
| `public/` | Interfaz, estilos, cliente e icono |
| `public/js/` | Protocolo, transporte y vista |
| `server/` | API, autenticación, configuración y WebSocket |
| `server/database/` | Esquema, migración, consultas y eventos PostgreSQL |
| `api/ws.js` | Entrada de producción |
| `server.js` | Entrada local |
| `tests/` | Pruebas unitarias, seguridad e integración |
| `vercel.json` | Región, función y rutas de despliegue |

### Decisiones de ingeniería

| Decisión | Motivo |
|---|---|
| REST + WebSocket | Separar consultas y autenticación de eventos en tiempo real |
| PostgreSQL sin Redis | Centralizar persistencia y coordinación en un servicio |
| Servidor autoritativo | Validar identidad, contenido y pertenencia a conversaciones |
| Reconexión con espera progresiva | Recuperar el servicio sin reintentos agresivos |
| MVP centrado en texto | Reducir complejidad antes de ampliar funcionalidades |

### Modelo de datos

| Tabla | Responsabilidad |
|---|---|
| `users` | Identidad y credenciales derivadas |
| `sessions` | Hash de token, usuario y caducidad |
| `conversations` | Identidad de conversación |
| `participants` | Pertenencia de usuarios |
| `direct_conversations` | Pareja única de usuarios |
| `messages` | Autor, contenido, conversación y fecha |

## API REST y WebSocket

| Método | Ruta | Función |
|---|---|---|
| POST | `/api/auth/register` | Registro |
| POST | `/api/auth/login` | Inicio de sesión |
| POST | `/api/auth/logout` | Cierre de sesión |
| GET | `/api/users/me` | Usuario actual |
| GET | `/api/users?q=nombre` | Búsqueda (hasta 30 resultados) |
| GET | `/api/conversations` | Conversaciones propias |
| POST | `/api/conversations` | Abrir conversación (`userId`) |
| GET | `/api/conversations/:id/messages` | Historial autorizado |

WebSocket: `/api/ws`. Ejemplo de mensaje del cliente:

```json
{"type":"message","conversationId":1,"content":"Hola"}
```

El servidor obtiene la identidad de la sesión, no del contenido enviado por el cliente. La sesión se comprueba también durante la conexión.

## Ejecución local

Requisitos: Node.js >=22.16, npm y PostgreSQL. Desde la raíz, en PowerShell:

```powershell
npm ci
Copy-Item .env.example .env
```

Configura `DATABASE_URL` con una base de desarrollo y `PORT=8080`. No sobrescribas un `.env` existente. Para Neon utiliza una cadena TLS válida.

```powershell
npm run db:init
npm start
```

Abre http://localhost:8080. La migración es aditiva; no borra cuentas ni mensajes existentes. Utiliza perfiles de navegador distintos para probar dos cuentas.

## Despliegue

Vercel Hobby, región Frankfurt (`fra1`), preset Other, raíz `./`, sin build personalizado. La configuración actual fija `maxDuration` en 300 segundos para `api/ws.js`; no es una garantía de duración de cada conexión.

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión PostgreSQL TLS, secreta |
| `DATABASE_DIRECT_URL` | Conexión directa para LISTEN/NOTIFY si la anterior usa pooler |
| `PUBLIC_ORIGIN` | `https://sonivay.vercel.app` (sin barra final) |
| `NODE_ENV` | `production` |

Configura las variables para Production y vuelve a desplegar tras modificarlas. No publiques `.env`, credenciales ni `node_modules`. Inicializa el esquema en la base correspondiente antes de utilizar la aplicación. No uses credenciales de producción en Preview.

## Seguridad y pruebas

Contraseñas de 12–128 caracteres derivadas con scrypt y sal aleatoria; nombres de 3–40 caracteres ASCII alfanuméricos o guion bajo. Tokens aleatorios almacenados como hash SHA-256, cookie HttpOnly, SameSite Strict y Secure en producción; caducidad de siete días. Consultas parametrizadas, comprobaciones de pertenencia, origen y tamaño de mensajes, y cabeceras de seguridad.

Límites iniciales por instancia: 200 conexiones, 200 operaciones pendientes y 30 mensajes por conexión cada diez segundos; diez intentos de autenticación por minuto según dirección remota. No son límites globales ni garantías de capacidad.

```powershell
npm test
npm run test:security
npm run test:integration
```

La integración requiere `TEST_DATABASE_URL` de una base exclusiva de pruebas, distinta de producción. No ejecutar contra datos reales. La auditoría requiere acceso al registro npm.

## Validación y limitaciones

Validación funcional comunicada por el desarrollador el 01/01/2027: acceso público, cuentas existentes, intercambio privado, reconexión, redes independientes, historial, móvil y cierre de sesión. Se observó una conexión WebSocket con estado HTTP 101 y una prueba de uso tras 56 minutos. La auditoría local de RC2 informó de cero vulnerabilidades; no equivale a una auditoría actual completa.

No existe cola offline durable ni confirmación idempotente de envío: la recuperación del historial no garantiza recuperar mensajes que nunca llegaron al servidor. Quedan pendientes pruebas ampliadas de carga, coordinación entre instancias, revocación concurrente y evaluación de accesibilidad. No se afirma cifrado de extremo a extremo, conformidad WCAG ni seguridad absoluta. Los mensajes se almacenan en PostgreSQL y pueden ser accesibles a administradores autorizados.

## Hoja de ruta

| Fase | Enfoque | Estado |
|---|---|---|
| 1–2 | Prototipo WebSocket y arquitectura modular | Completada |
| 3 | Persistencia PostgreSQL | Completada |
| 4 | Autenticación | Completada |
| 5 | Conversaciones privadas | Completada |
| 6 | Seguridad inicial, usabilidad y despliegue MVP | Validación funcional completada |
| 7 | Contactos, presencia, escritura, zumbidos, emoticonos y notificaciones | Prevista |
| 8 | Aplicación de escritorio | Prevista |
| 9 | Identidad Frutiger Aero | Prevista |
| 10 | Mascotas interactivas deterministas | Prevista |
| 11 | Validación y lanzamiento 1.0 | Prevista |

## Licencia

Todos los derechos reservados. Consulta [LICENSE](LICENSE). Los componentes de terceros conservan sus licencias. Repositorio público no equivale a software de código abierto.
