# Sonivay 0.4.0 — conversaciones privadas

Node.js >=22.16, Express, ws y PostgreSQL (Neon). Sin Redis.

1. Conserva tu .env anterior (DATABASE_URL con TLS y PORT=8080). Nunca lo publiques.
2. npm ci
3. npm run db:init (migración aditiva; crea direct_conversations, conserva cuentas e historial anterior).
4. npm start; abre http://localhost:8080.

Registra dos cuentas en navegadores o perfiles distintos. Busca el prefijo del usuario, abre conversación y envía mensajes. La pareja de usuarios tiene una única conversación. Comprueba con una tercera cuenta que no puede leer ni enviar a la conversación ajena. Reinicia y comprueba el historial. La sala general anterior permanece en SQL, pero no es accesible por la API ni WebSocket.

API autenticada: GET /api/users?q=nombre, GET /api/conversations, POST /api/conversations {userId}, GET /api/conversations/:id/messages. WebSocket: {type:'message',conversationId,content}; el servidor asigna id del autor, username, messageId y createdAt. Historial de los últimos 200 mensajes, ordenado y deduplicado en cliente. La búsqueda devuelve hasta 30 coincidencias. Sin paginación ni confirmación de entrega al destinatario todavía.

npm test: pruebas unitarias. npm run test:integration: requiere TEST_DATABASE_URL de una base exclusiva de pruebas, distinta de DATABASE_URL. Crea cuentas y mensajes de prueba. No ejecutar contra producción.

Limitaciones: una sola instancia de backend; despliegue Vercel, seguridad de producción, auditoría de dependencias, pruebas reales Neon y navegador pendientes. No publicar todavía. Las cuentas antiguas se mantienen; la migración no borra datos.

## 0.5.0-rc.1 — candidato local
Formularios separados, confirmación de contraseña, mensajes con avatar y hora, cabeceras HTTP de seguridad. No se requiere migración nueva. El despliegue y la auditoría de dependencias quedan pendientes. El servidor necesita un alojamiento que admita procesos Node persistentes y upgrades WebSocket; no asumir compatibilidad de Vercel sin comprobarla. En producción configurar NODE_ENV=production, HTTPS y proxy que preserve Host y Origin. No publicar .env. Validar con tres cuentas y dos redes antes de etiquetar 0.5.0.

## Seguridad RC2
Ejecutar `npm ci` y `npm run test:security` (requiere acceso al registro npm para la auditoría). Para integración usar `npm run test:integration` con TEST_DATABASE_URL en una base exclusiva de pruebas, nunca producción. En producción configurar NODE_ENV=production y PUBLIC_ORIGIN con el origen HTTPS exacto sin barra final. Límites iniciales por instancia: 200 conexiones WebSocket, 200 operaciones pendientes, 30 mensajes por conexión cada 10 segundos. No sustituyen protección perimetral ni límites distribuidos. Pendientes: auditoría de dependencias en línea, integración PostgreSQL, pruebas de carga, expiración y revocación concurrente, configuración de proxy y despliegue. No se modifica el esquema.

## Candidato rc.3: despliegue Vercel

1. `npm ci`, `npm test`, `npm run db:init`, `npm start` para verificar localmente.
2. Crear repositorio GitHub y subir archivos incluyendo `.gitignore`, nunca `.env`.
3. Importar en Vercel como Other, Fluid compute habilitado, Node 22, región Frankfurt. Sin build personalizado. Añadir dominio propio en Settings > Domains y seguir los registros DNS indicados allí.
4. Variables Production: `DATABASE_URL` (Neon TLS), `DATABASE_DIRECT_URL` (conexión directa Neon sin pooler, si la primera es pooled), `PUBLIC_ORIGIN=https://dominio-real` (sin barra final). NODE_ENV debe ser production. No usar credenciales de producción en Preview.
5. Abrir únicamente el dominio canónico configurado. Verificar login, API, WebSocket `/api/ws`, reconexión después de cinco minutos, dos usuarios en redes distintas y aislamiento. Revisar logs y consumo.

La entrega no está desplegada ni validada en Vercel. Las rutas reescritas y LISTEN/NOTIFY necesitan pruebas reales. Las notificaciones no son durables: al reconectar se recuperan los últimos 200 mensajes, no un replay ilimitado. El envío no tiene confirmación idempotente; no reenviar automáticamente mensajes dudosos. Límites de autenticación y conexiones son por instancia, no globales. No hay migración de esquema nueva. No comprar un dominio hasta verificar disponibilidad y precio.
