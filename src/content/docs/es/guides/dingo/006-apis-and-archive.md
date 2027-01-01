---
title: API y servicios de archivo de Dingo
description: Configura las API de aplicaciones de Dingo y el tráfico de archivo entre nodos mediante Bark.
---

## API de aplicaciones

Las interfaces REST compatibles con Blockfrost, Mesh/Rosetta, UTxO RPC y Kupo de Dingo atienden a clientes de aplicaciones. Requieren `storageMode: api`, que conserva el historial de transacciones para las consultas. Configura cada servicio bajo `plugins.api`; establece su puerto en `0` para desactivarlo.

| Interfaz | Protocolo | Puerto predeterminado |
| --- | --- | ---: |
| API compatible con Blockfrost | HTTP/REST | `3000` |
| Mesh (Rosetta) | HTTP/REST | `8080` |
| UTxO RPC | Connect/gRPC y HTTP | `9090` |
| API compatible con Kupo | HTTP/REST | Predeterminado: `port: 0` (desactivado); ejemplo del proveedor integrado: `1442` |

Kupo utiliza el proveedor integrado. Actívalo con `storageMode: api` y un puerto distinto de cero. Por ejemplo:

```yaml
storageMode: api
plugins:
  api:
    kupo:
      provider: builtin
      config:
        port: 1442
```

La opción `--kupo-provider=builtin` selecciona el proveedor integrado desde la línea de comandos. La clave YAML del puerto es `plugins.api.kupo.config.port`; la variable de entorno correspondiente es `DINGO_PLUGINS_API_KUPO_CONFIG_PORT`. El proveedor sigue el ciclo normal de inicio y parada del nodo.

Por ejemplo, activa los proveedores integrados de Blockfrost y UTxO RPC en `dingo.yaml`:

```yaml
storageMode: api
plugins:
  api:
    blockfrost:
      provider: builtin
      config:
        port: 3000
        host: 127.0.0.1
        maxConcurrentMutations: 4
        maxConcurrentMutationsPerClient: 1
        maxConcurrentPoolLists: 4
        maxConcurrentPoolListsPerClient: 1
    utxorpc:
      provider: builtin
      config:
        port: 9090
        host: "127.0.0.1"
```

### Solicitudes de modificación de Blockfrost

El proveedor integrado de Blockfrost escucha en `127.0.0.1` de forma predeterminada. No hereda el `bindAddr` raíz salvo que `plugins.api.blockfrost.config.host` esté explícitamente vacío. Establece un host concreto para exponerlo en otra interfaz.

Las solicitudes de modificación son anónimas y no requieren credenciales. Dingo deja sin límite cada opción que se omite o se establece en `0`: `maxConcurrentMutations` controla el límite global y `maxConcurrentMutationsPerClient`, el límite por cliente. Un valor positivo activa el límite correspondiente. Dingo permite configurar un límite positivo por cliente aunque el límite global permanezca desactivado. Cuando `maxConcurrentMutations` es positivo, `maxConcurrentMutationsPerClient` debe ser menor o igual que ese valor.

Configura límites de admisión opcionales e independientes para las listas de pools. `maxConcurrentPoolLists` limita el trabajo global y `maxConcurrentPoolListsPerClient` limita el trabajo de cada cliente para `GET /api/v0/pools` y `GET /api/v0/pools/retiring`. Un valor positivo activa el límite correspondiente. Si una solicitud supera un límite habilitado, Dingo devuelve HTTP `429` con `Retry-After: 1`. Estos límites no modifican los límites de las solicitudes de modificación.

Las siguientes rutas aceptan solicitudes anónimas:

| Ruta | Autenticación y admisión |
| --- | --- |
| `POST /api/v0/tx/submit` | Acepta solicitudes anónimas y consume capacidad de admisión de modificaciones. |
| `POST /api/v0/utils/txs/evaluate` | Acepta solicitudes anónimas y consume capacidad de admisión de modificaciones. |
| `POST /api/v0/utils/txs/evaluate/utxos` | Acepta solicitudes anónimas y consume capacidad de admisión de modificaciones. |

Conserva la validación de las solicitudes. Dingo comprueba la capacidad antes de leer el cuerpo de la solicitud y solo acepta la solicitud cuando todos los límites habilitados tienen capacidad: el límite global del servidor y, si se configura, el límite del cliente remoto. Si se agota un límite habilitado, Dingo devuelve HTTP `429` con `Retry-After: 1`. Cuando ambos límites se omiten o se establecen en `0`, Dingo no devuelve este `429` por admisión.

Las rutas de modificación aceptan acceso HTTP sin TLS. Conserva el host de loopback predeterminado salvo que decidas expresamente permitir el acceso externo a estas operaciones.

Este sitio incluye la referencia de configuración completa de v0.104.1 y el archivo [`dingo.yaml.example`](https://raw.githubusercontent.com/blinklabs-io/dingo/v0.104.1/dingo.yaml.example) correspondiente. Utiliza archivos de configuración de la misma versión que el programa; las opciones de los proveedores pueden cambiar entre versiones.

## Acceso seguro a las API

La dirección de escucha compartida de las API se aplica a los proveedores seleccionados, incluido Kupo. El proveedor integrado de UTxO RPC escucha en `127.0.0.1` de forma predeterminada. Una dirección de escucha compartida más amplia no cambia este valor. Para permitir el acceso remoto, establece explícitamente `plugins.api.utxorpc.config.host`. Los ajustes `api.tls` y `api.auth` definen valores predeterminados compartidos. Cada proveedor puede sustituir cualquiera de estas políticas en su bloque `plugins.api.<name>.config`. La configuración TLS específica del proveedor tiene prioridad sobre la compartida.

La autenticación compartida de las API está desactivada de forma predeterminada. Las rutas de modificación del proveedor integrado de Blockfrost aceptan solicitudes anónimas. Los límites de admisión de modificaciones solo se aplican a esas rutas de Blockfrost, no a todas las rutas del servicio.

Cuando actives la autenticación por token, envía `Authorization: Bearer <token>`. Las rutas HTTP y Connect/gRPC de UTxO RPC también utilizan el token Bearer.

La autenticación se aplica a todas las rutas del servicio, incluidas las comprobaciones de estado. Configura las sondas para enviar el token o utiliza una comprobación TCP si no pueden adjuntar credenciales. Dingo rechaza al inicio los pares de certificado y clave TLS incompletos y no registra el contenido de tokens ni claves.

También puedes situar las API detrás de un proxy inverso o una pasarela de API. Elige un único lugar para terminar TLS y autenticar las solicitudes, y ajusta la política del servicio de Dingo a esa implementación.

### Comportamiento de Ogmios

`acquireLedgerState` rechaza el punto `origin` con el código `2000` y el mensaje `Target point is too old.` incluso cuando la cadena todavía se encuentra dentro de la ventana de bloques `k` de `cardano-node`. `cardano-node` acepta `origin` mientras la cadena conserva como máximo `k` bloques.

Para los puntos distintos de `origin`, Dingo puede adquirir estados hasta el límite del historial que conserva el libro mayor, incluso cuando el punto es más antiguo que la ventana de bloques `k`. Si el punto antiguo ya no existe en el historial conservado, Dingo devuelve `Target doesn't or no longer exist.`.

Al enviar una transacción cuyas entradas ya están todas gastadas, Ogmios devuelve el código `3173` sin datos cuando el libro mayor está en la era Dijkstra. En las eras anteriores, devuelve el código `3997` con el mensaje en `data.error`.

En las respuestas JSON de bloques Dijkstra, un encabezado que contiene campos Leios coloca la etiqueta del software en `protocol.softwareTag` y añade `leios.blockBodyContainsLeiosCert`. Cuando el encabezado contiene un anuncio Leios, la respuesta también incluye `leios.ebReferencesAnnouncement` con `hash` y `size.bytes`. Un encabezado sin campos Leios conserva la estructura de protocolo de estilo Babbage y omite el objeto `leios`.

La decodificación de transacciones Dijkstra identifica correctamente las transacciones que no contienen campos exclusivos de Dijkstra. Dingo mantiene la lectura de las transacciones de cada bloque dentro de los límites de los datos de su fragmento correspondiente.

## Tráfico de archivo de Bark

Bark es un protocolo de archivo entre nodos Dingo, independiente de las API de aplicaciones. Un nodo de archivo puede servir bloques históricos desde almacenamiento de objetos compatible con URL firmadas. Un nodo con caducidad del historial puede recurrir a un archivo Bark cuando caduquen sus archivos de bloques locales antiguos; consulta [Arranque y mantenimiento de datos](/es/guides/dingo/007-bootstrap-and-data-maintenance/).

Bark no incorpora autenticación para el tráfico de archivo ordinario. Mantenlo en una red de confianza. Ese tráfico sigue separado del `LifecycleService` opcional.

### LifecycleService de Bark

Bark puede exponer un `LifecycleService` remoto para gestionar el ciclo de vida del nodo. Está desactivado de forma predeterminada. Actívalo con `barkLifecycleEnabled: true`, `--bark-lifecycle-enabled` o `DINGO_BARK_LIFECYCLE_ENABLED=true`.

Antes de iniciar el nodo, configura estos ajustes:

- Establece `barkPort` en un puerto distinto de cero mediante `--bark-port` o `DINGO_BARK_PORT`.
- Establece `barkHost` para elegir la interfaz de red mediante `--bark-host` o `DINGO_BARK_HOST`. Si queda vacío, Bark escucha en `0.0.0.0`.

De forma predeterminada, `DatabaseService` y `LifecycleService` aceptan llamadas anónimas. Para exigir mTLS en uno de estos servicios, configura `barkClientCaFilePath` y la lista de huellas SHA-256 correspondiente: `barkOperatorCertificateFingerprints` para `DatabaseService` o `barkLifecycleOperatorCertificateFingerprints` para `LifecycleService`. También puedes usar `barkOperatorClientCommonNames` o `barkLifecycleOperatorClientCommonNames` para autorizar nombres comunes. Las listas de `DatabaseService` y `LifecycleService` son independientes; configurar la lista de un servicio no protege el otro. La CA de cliente por sí sola no autoriza a ningún cliente.

Cuando configures cualquiera de estas listas, Bark requiere el certificado y la clave del servidor, además del archivo de CA de cliente. Bark usa el par dedicado `barkTlsCertFilePath` y `barkTlsKeyFilePath` cuando ambos están configurados; si no, utiliza el par compartido `tlsCertFilePath` y `tlsKeyFilePath`. Para la autorización por nombre común, el cliente debe presentar un certificado que la CA configurada haya verificado, cuyo sujeto contenga únicamente un nombre común no vacío, sin otros atributos, y cuyo uso extendido de clave incluya explícitamente la autenticación de cliente (`clientAuth`).

Para `EventService`, `barkEventPublishOperatorCertificateFingerprints` y `barkEventPublishOperatorClientCommonNames` restringen únicamente `Publish` y `PublishBatch` a los clientes autorizados. Si ambas listas están vacías, esas operaciones aceptan llamadas anónimas. Las lecturas, las suscripciones y las llamadas de esquema de `EventService` permanecen anónimas.

En cada nuevo handshake, Bark vuelve a cargar los pares de claves TLS y los paquetes de certificados de CA de cliente cuando los archivos cambian, sin reiniciar el nodo. Si una recarga falla, Bark conserva el último material válido y continúa utilizándolo.

Las operaciones remotas `Stop` y `Restart` continúan después del plazo de la solicitud hasta que Dingo termina de cerrar el almacenamiento durable. `Restart` solo inicia el reinicio después de completar ese cierre. Configura el supervisor para permitir `shutdownTimeout` más el tiempo que necesita el almacenamiento durable para cerrarse. Dingo registra avisos de progreso mientras el cierre se prolonga y avisos cuando supera el plazo; solo `SIGKILL` puede interrumpir por la fuerza un cierre bloqueado.

Cuando `barkHost` expone el servicio fuera de loopback, aplica controles de red para limitar el acceso al `LifecycleService`.

Bark solo acepta URL firmadas de descarga de bloques cuando su origen HTTPS normalizado coincide con el origen HTTPS normalizado configurado o con un origen de descarga permitido explícitamente. El origen normalizado incluye el esquema, el host en minúsculas y el puerto efectivo. Bark aplica la misma política a los destinos de las redirecciones.

De forma predeterminada, `barkBlockDownloadAllowPrivateAddresses` es `false`, por lo que Bark rechaza los destinos de descarga de bloques cuya dirección resuelta sea privada o de uso especial. Establece `barkBlockDownloadAllowPrivateAddresses` en `true`, usa `--bark-block-download-allow-private-addresses` o configura `DINGO_BARK_BLOCK_DOWNLOAD_ALLOW_PRIVATE_ADDRESSES=true` para permitir esas direcciones únicamente en los destinos de descarga de bloques. Esta opción no desactiva la lista de orígenes permitidos, la exigencia de HTTPS ni la validación de redirecciones.

Para las solicitudes de descarga de bloques, Bark no utiliza los ajustes de proxy HTTP del entorno ni las funciones de conexión proporcionadas por el llamador. Estas reglas solo se aplican a las descargas de bloques; el cliente RPC de Bark, configurado por separado, sigue gestionando las llamadas RPC de archivo.

---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
