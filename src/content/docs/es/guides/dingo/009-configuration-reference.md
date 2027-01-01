---
title: "Referencia de configuración de Dingo v0.104.1"
description: Referencia y ejemplo completo de configuración de Dingo v0.104.1.
---

Esta página describe la configuración incluida en Dingo v0.104.1. La referencia completa de campos, descripciones, valores predeterminados, variables de entorno, opciones CLI, ajustes de proveedores y patrones de despliegue está en el archivo [`dingo.yaml.example`](https://raw.githubusercontent.com/blinklabs-io/dingo/v0.104.1/dingo.yaml.example) de esa versión. También puedes consultarlo en el [código de Dingo v0.104.1](https://github.com/blinklabs-io/dingo/blob/v0.104.1/dingo.yaml.example).

El ejemplo no contiene ajustes activos. Deja los valores comentados para utilizar los valores predeterminados de Dingo; descomenta un ajuste únicamente cuando quieras sustituir su valor predeterminado. No copies la configuración de otra versión sin revisar el ejemplo correspondiente, porque los campos y su comportamiento pueden cambiar.

## Prelación de configuración

Dingo busca cada ajuste primero en la línea de comandos, después en las variables de entorno, luego en el archivo YAML y finalmente en los valores predeterminados integrados. El ejemplo documenta las opciones CLI y variables de entorno junto a cada campo. Consulta [Configuración del nodo y modos de almacenamiento](/es/guides/dingo/005-node-configuration/) para conocer las principales opciones de ejecución.

### Configuración Cardano del archivo del nodo

`TxSubmissionLogicVersion` pertenece al archivo de configuración del nodo Cardano y sigue siendo la clave heredada. `Configuration.Network.TxSubmissionLogic` es la clave envolvente correspondiente. Ninguna de las dos es un ajuste nativo de Dingo y no tiene una opción CLI ni una variable de entorno equivalente.

| Configuración | Clave del archivo Cardano | Opción CLI de Dingo | Variable de entorno de Dingo | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Estrategia de envío de transacciones | `TxSubmissionLogicVersion` | — | — | Clave heredada de cardano-node. Sin ninguna de las dos claves, Dingo utiliza `TxSubmissionLogicV1`. Esta clave acepta `TxSubmissionLogicV1` y `TxSubmissionLogicV2`; la configuración integrada de Musashi utiliza `TxSubmissionLogicV2`. Dingo rechaza los valores desconocidos durante la carga de la configuración. |
| Estrategia de envío de transacciones | `Configuration.Network.TxSubmissionLogic` | — | — | En el formato envolvente, acepta exactamente la cadena `V1` o un objeto con una entrada `V2` cuyo valor también sea un objeto. Dingo traduce ambas formas al ajuste `TxSubmissionLogicVersion` y no interpreta campos dentro del objeto `V2`. |

El archivo de configuración del nodo Cardano admite tanto el formato plano existente como el formato envolvente con una versión entera de `2` a `5`. En el formato envolvente, `Version` debe ser uno de esos enteros y `Configuration` debe ser un objeto. Un ejemplo compacto de la versión `4` es:

```yaml
Version: 4
Configuration:
  Protocol:
    ByronGenesisFile: byron-genesis.json
    ShelleyGenesisFile: shelley-genesis.json
  Testing:
    DijkstraGenesisFile: dijkstra-genesis.json
  Consensus:
    ConsensusMode: GenesisMode
  Network:
    TxSubmissionLogic: V1
    DeadlineTargetNumberOfRootPeers: 7
    DeadlineTargetNumberOfKnownPeers: 80
    DeadlineTargetNumberOfEstablishedPeers: 30
    DeadlineTargetNumberOfActivePeers: 15
```

Dingo asigna las secciones `Protocol`, `Testing`, `Consensus` y `Network` a los campos existentes de configuración del nodo. `Protocol` contiene la configuración de los archivos y hashes de génesis; `Testing` contiene la configuración de génesis de Dijkstra y las anulaciones de épocas de bifurcación; `Consensus` contiene `ConsensusMode`; y `Network` contiene los ajustes de red, incluido `PeerSharing`, `TxSubmissionLogic` y los objetivos de pares. En `Network`, Dingo asigna `DeadlineTargetNumberOfRootPeers`, `DeadlineTargetNumberOfKnownPeers`, `DeadlineTargetNumberOfEstablishedPeers` y `DeadlineTargetNumberOfActivePeers` respectivamente a `TargetNumberOfRootPeers`, `TargetNumberOfKnownPeers`, `TargetNumberOfEstablishedPeers` y `TargetNumberOfActivePeers`.

En la versión `5`, Dingo exige que `Configuration.Protocol` contenga `DijkstraGenesisFile` y `DijkstraGenesisHash` como cadenas escalares no vacías. Si `Protocol` no contiene ninguna de esas dos claves, Dingo busca ambas en `Configuration.Testing` y también exige que sean cadenas escalares no vacías. Si `Protocol` contiene solo una de las claves, Dingo no aplica la alternativa de `Testing` y exige las dos claves en `Protocol`. Las versiones `2` a `4` conservan el comportamiento anterior: los valores de Dijkstra son opcionales y, cuando el archivo los incluye, Dingo los lee desde `Testing`.

Dingo puede cargar las configuraciones mainnet distribuidas con cardano-node `11.3.0` en la versión `4` y con cardano-node `12.0.0` en la versión `5`.

Dingo rechaza los datos del formato envolvente cuando el archivo omite `Version` o `Configuration`, cuando `Version` no es un entero entre `2` y `5`, cuando `Configuration` o una sección admitida no es un objeto, o cuando el archivo omite una estructura obligatoria o la presenta con formato incorrecto. Las versiones fuera de `2` a `5` no son compatibles. Dingo también rechaza cualquier clave duplicada, incluidas las que aparecen en distintas secciones o las que establecen el mismo campo efectivo, como un objetivo `TargetNumberOf*Peers` y su alias `DeadlineTargetNumberOf*Peers`; si aparecen `TxSubmissionLogicVersion` y `Configuration.Network.TxSubmissionLogic` para el mismo ajuste, Dingo las rechaza como una configuración duplicada o conflictiva. Dentro del formato envolvente, Dingo aplica igualmente la validación de `TxSubmissionLogicVersion`; la configuración integrada de Musashi utiliza `TxSubmissionLogicV2`.

## Áreas de configuración

| Zona | Ajustes principales | Propósito |
| --- | --- | --- |
| Redes y rutas | `network`, `networkMagic`, `cardanoConfig`, `topology`, `databasePath`, `socketPath`, `socketMode` | Selecciona una red Cardano y las rutas de configuración del nodo, topología y datos. |
| Servicios y diagnósticos | `bindAddr`, `privateBindAddr`, `relayPort`, `privatePort`, `metricsBindAddr`, `metricsAuthToken`, `metricsPort`, `healthPort`, `debugPort`, `debugBindAddr`, `trustedNtCIdleTimeout`, `debugMutexProfileFraction`, `debugBlockProfileRate`, `tracing`, `tracingEndpoint`, `tracingServiceName`, `tracingSampleRatio`, `tracingAlwaysSamplePools`, `localStateQueryViewMaxLifetime` | Configura los servicios públicos y privados, métricas, sondas de estado, perfiles, trazas y duración de instantáneas LocalStateQuery. |
| Registro y TLS | `logging`, `tlsCertFilePath`, `tlsKeyFilePath`, `api.tls` | Selecciona la salida de registros y protege los servicios compatibles de API o Bark. |
| Almacenamiento y API | `storageMode`, `plugins.storage`, `plugins.mempool`, `plugins.api`, `corsAllowedOrigins` | Elige el historial almacenado, proveedores de almacenamiento, orden de transacciones y API de aplicaciones. |
| Consenso, selección y almacén de plugins | `plugins.consensus`, `pluginStore` | Selecciona el proveedor de consenso y gestiona los plugins externos instalados. |
| Arranque y sincronización | `mithril`, `mithril.signer`, `mithril.downloadMaxBytes`, `mithril.windowChunks`, `mithril.downloadWorkers`, `mithril.server`, `mithril.server.aggregator`, `genesisBootstrap`, `genesisBootstrap.corroborationPeers`, `genesisBootstrap.controlGroups`, `genesisBootstrap.chainSyncJumping`, `intersectTip`, `immutableDbPath`, `chainsync`, `validateHistorical`, `strictUtxoValidation` | Configura el arranque desde instantáneas o génesis, la sincronización y la validación histórica. |
| Gestión de los pares | `targetNumberOfKnownPeers`, `targetNumberOfEstablishedPeers`, `targetNumberOfActivePeers`, `targetNumberOfRootPeers`, `activePeersTopologyQuota`, `activePeersGossipQuota`, `activePeersLedgerQuota`, `inboundWarmTarget`, `inboundHotQuota`, `inboundMinTenure`, `inboundHotScoreThreshold`, `inboundPruneAfter`, `inboundDuplexOnlyForHot`, `inboundCooldown`, `txSubmissionMaxPerSecond` | Establece objetivos de pares, cuotas de origen, políticas de pares entrantes y límites de ofertas de transacciones. |
| Producción de bloques y reglas del ledger | `blockProducer`, `blockProducerPools`, `shelley*`, `forge*`, `validateForgedBlock`, `minPoolMargin`, `pledgeLeverage*`, `fullPotRewards*`, `delegatorInactivity*`, `ledgerApplyRowBatchingEnabled`, `ledgerPrefetchAheadEnabled`, `ledgerValidateAheadEnabled` | Configura claves de forjado, umbrales de seguridad y comportamientos opcionales del ledger. |
| Archivo y ciclo de vida de bases de datos | `bark*`, `historyExpiry`, `databaseLifecycle` | Sirve o consume datos de archivo, hace caducar el historial local y gestiona instantáneas. |
| Índices opcionales y diagnósticos | `midnight`, `midnight.authTokenPolicyId`, `midnight.authTokenAssetName`, `tokenRegistry`, `tokenRegistry.manifestUrl`, `tokenRegistry.trustedManifestKey`, `tokenRegistry.allowRollback`, `koiosParity`, `cache`, `skipRewardLiveStakeBackfillCheck` | Configura índices opcionales, actualizaciones autenticadas del registro, diagnósticos de paridad, caché y validación de inicio. |

El objetivo de `targetNumberOfKnownPeers` cuenta conjuntamente los pares `cold`, `warm` y `hot`. Cuando el total supera el objetivo, Dingo solo elimina pares `cold`. Los pares `warm` y `hot` consumen parte de ese presupuesto.

### Red y escucha

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Comportamiento |
| --- | --- | --- | --- | --- |
| Puerto relay | `relayPort` | — | — | Dingo utiliza el puerto configurado para las conexiones relay entrantes y lo reutiliza como puerto de origen para las conexiones salientes del gestor de conexiones. Los pares pueden reutilizar esas conexiones como conexiones dúplex, lo que reduce las conexiones salientes duplicadas. |
| Límite de ofertas de envío de transacciones por par | `txSubmissionMaxPerSecond` | `--tx-submission-max-per-second` | `DINGO_TX_SUBMISSION_MAX_PER_SECOND` | `100` cuando se omite. Limita las ofertas entrantes de `TxSubmission` aceptadas por segundo para cada par. `0` desactiva el limitador. Dingo rechaza los valores negativos durante la validación de la configuración. |

### Proveedor de consenso

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Proveedor de consenso | `plugins.consensus.provider` | `--consensus` | `DINGO_PLUGINS_CONSENSUS_PROVIDER` | `praos` de forma predeterminada. `tachys` también es válido para redes compatibles. Selecciona el proveedor para validar cabeceras, comparar cadenas y programar líderes. |

Dingo registra en el directorio de datos la identidad de base de datos del proveedor seleccionado. Si la identidad almacenada difiere de la del proveedor seleccionado, rechaza el inicio. `tachys` rechaza el arranque si se activa el bootstrap de Genesis o Mithril, el modo Leios, el inicio o la transición Dijkstra, si falta la configuración de génesis de Shelley, si las épocas de Shelley a Babbage no son cero o si `activeSlotsCoeff` no es `1/1`.

Praos es el proveedor predeterminado. Por compatibilidad con las bases de datos Praos existentes, una base de datos no vacía y sin identificar se acepta cuando la identidad seleccionada es `praos/v1`, y Dingo registra esa identidad si la comprobación tiene éxito. Con cualquier otra identidad seleccionada, rechaza una base de datos no vacía y sin identificar; seleccionar Tachys para una base de datos identificada como Praos también falla. Una base de datos vacía puede adoptar la identidad del proveedor seleccionado antes de importar datos de la cadena.

### Almacén de plugins externos

Los editores distribuyen los plugins externos como artefactos OCI firmados; Dingo los instala y registra en `plugins.lock` la versión exacta que el nodo puede ejecutar. Configura los siguientes ajustes bajo `pluginStore`:

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Directorio del almacén de plugins | `pluginStore.dir` | `--plugin-dir` | `DINGO_PLUGIN_STORE_DIR` | `.dingo-plugins`. Dingo instala cada plugin en `<dir>/<name>/<digest>`. |
| Archivo de bloqueo | `pluginStore.lockFile` | `--plugin-lock-file` | `DINGO_PLUGIN_STORE_LOCK_FILE` | `<dir>/plugins.lock`. El archivo fija el repositorio, la versión, la plataforma, el resumen firmado, los hashes SHA-256 del ejecutable y de `manifest.json`, y los permisos concedidos. |
| Permitir plugins de desarrollo | `pluginStore.allowDev` | `--plugin-allow-dev` | `DINGO_PLUGIN_STORE_ALLOW_DEV` | `false`. Debe ser `true` para ejecutar proveedores `file://` o proveedores no bloqueados que definan su propio `command` o `permissions`. |
| Raíz de confianza de Sigstore | `pluginStore.trust.trustedRoot` | `--plugin-trusted-root` | `DINGO_PLUGIN_STORE_TRUSTED_ROOT` | Utiliza la raíz pública mediante TUF. Configura una ruta local a `trusted_root.json` para verificar firmas sin acceso de red. |
| Identidades de confianza | `pluginStore.trust.identities` | Solo YAML | — | Lista vacía: acepta la identidad de publicación de Blink Labs para la imagen de plugins firmada en una etiqueta `vX.Y.Z`. Cada entrada define `issuer` y un patrón `subject` que debe coincidir completamente. |

El comando `dingo plugin` administra los plugins y actualiza `plugins.lock`:

| Comando | Función |
| --- | --- |
| `dingo plugin install <ref>` | Resuelve y verifica un artefacto OCI firmado, solicita confirmación e instala el plugin. `--yes` omite la confirmación y `--platform os/arch` selecciona otra plataforma. La referencia requiere una etiqueta o un resumen; Dingo no asume `latest`. |
| `dingo plugin list` | Muestra el estado de los plugins bloqueados y los directorios que el archivo de bloqueo no incluye. |
| `dingo plugin remove <name>` | Elimina el plugin y su entrada del archivo de bloqueo. |
| `dingo plugin verify [name]` | Comprueba los archivos instalados frente al archivo de bloqueo. `--online` verifica también el artefacto firmado. Sin nombre, comprueba todos los plugins bloqueados. |
| `dingo plugin update [name]` | Actualiza a la etiqueta `vX.Y.Z` más alta o a la indicada con `--to <tag>`. Sin nombre, actualiza todos los plugins bloqueados. |

En el inicio y en `dingo plugin verify`, Dingo rechaza un plugin cuando falta su entrada en `plugins.lock`, falta el directorio de la versión, el ejecutable o `manifest.json` no son archivos regulares o son enlaces simbólicos, los hashes no coinciden o el almacén permite modificaciones inseguras. En Unix, Dingo exige que las rutas del almacén pertenezcan al usuario actual o a root y que ningún grupo u otro usuario pueda modificarlas, salvo un directorio con `sticky bit`. Dingo detiene el inicio antes de ejecutar el plugin. Un archivo de bloqueo ilegible o no reconocido también provoca un error.

Un proveedor `file://` ejecuta un binario local sin instalación, verificación de firma ni archivo de bloqueo. Dingo solo lo permite cuando `pluginStore.allowDev` está activado mediante YAML, `--plugin-allow-dev` o `DINGO_PLUGIN_STORE_ALLOW_DEV`, y registra una advertencia durante el inicio. Este modo está destinado al desarrollo.

### Capacidad del mempool

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Capacidad del mempool | `plugins.mempool.config.capacity` | — | — | `1 MiB` en los modos estándar y Praos. En modo Leios o en la red Musashi por nombre o por magic, Dingo usa `25 MiB` únicamente cuando el comité de Leios de la época actual puede alcanzar su umbral de quórum; si el comité no puede alcanzar el quórum o Dingo no puede resolverlo, mantiene `1 MiB`. Una capacidad explícita sustituye estos valores predeterminados y permanece fija; no cambia con el comité. |

### Procesamiento del ledger

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Agrupación de filas del ledger | `ledgerApplyRowBatchingEnabled` | `--ledger-apply-row-batching-enabled` | `DINGO_LEDGER_APPLY_ROW_BATCHING_ENABLED` | `false`, desactivado. En modo core, agrupa varias filas de los deltas de bloques sin validar que lo permiten. Se transmite a `serve` y `dingo load`; el modo API ya utiliza agrupación. No afecta al consenso. |
| Lectura anticipada del ledger | `ledgerPrefetchAheadEnabled` | `--ledger-prefetch-ahead-enabled` | `DINGO_LEDGER_PREFETCH_AHEAD_ENABLED` | `true`, activado. Para bloques validados, lee por adelantado los UTxO de entrada del siguiente bloque desde una transacción de solo lectura mientras se aplica el actual. Desactivarlo también desactiva la validación anticipada. No afecta al consenso. |
| Validación anticipada del ledger | `ledgerValidateAheadEnabled` | `--ledger-validate-ahead-enabled` | `DINGO_LEDGER_VALIDATE_AHEAD_ENABLED` | `true`, activado. Verifica las firmas de testigos de bloques validados antes de aplicarlos. Requiere `ledgerPrefetchAheadEnabled`; desactivar la lectura anticipada también desactiva esta validación. No afecta al consenso. |
| Caché de bloques del conjunto UTxO vivo | `ledgerUtxoBlockCacheSize` | `--ledger-utxo-block-cache-size` | `DINGO_LEDGER_UTXO_BLOCK_CACHE_SIZE` | `0` bytes, que conserva el valor predeterminado de Badger de `256 MiB`. Configura en bytes la caché de bloques del almacén Badger del conjunto UTxO vivo. Dingo rechaza los valores negativos. |
| Tamaño de memtable del conjunto UTxO vivo | `ledgerUtxoMemTableSize` | `--ledger-utxo-mem-table-size` | `DINGO_LEDGER_UTXO_MEM_TABLE_SIZE` | `0` bytes, que conserva el valor predeterminado de Badger de `64 MiB`. Configura en bytes la memtable del almacén Badger del conjunto UTxO vivo. Dingo rechaza los valores negativos y exige al menos `6.990.507` bytes cuando el valor no es cero. |
| Umbral bajo de Blockfetch | `blockfetchLowWatermarkEnabled` | `--blockfetch-low-watermark-enabled` | `DINGO_BLOCKFETCH_LOW_WATERMARK_ENABLED` | `false`, desactivado. Si la cabecera está lejos de la punta del par, inicia blockfetch tras encolar un rango de cabeceras en lugar de esperar a cuatro. No cambia la capacidad de la cola ni afecta al consenso. |

Estos ajustes controlan el almacenamiento del conjunto UTxO vivo. Son independientes de las cachés configuradas bajo `plugins.storage.blob.config`, que pertenecen a otra configuración de Badger.

### Servicio de métricas

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Dirección de escucha de métricas | `metricsBindAddr` | `--metrics-bind-addr` | `DINGO_METRICS_BIND_ADDR` | `127.0.0.1`. Es independiente de `bindAddr` y utiliza loopback de forma predeterminada. Establece explícitamente una dirección comodín o accesible remotamente si el recopilador está fuera del contenedor o del host. |
| Token de autenticación de métricas | `metricsAuthToken` | — | `DINGO_METRICS_AUTH_TOKEN` | Entrada heredada que Dingo ignora y que no tiene efecto. Los extremos de métricas aceptan solicitudes anónimas y no requieren token, `Authorization: Bearer` ni TLS. |
| Puerto de métricas | `metricsPort` | `--metrics-port` | — | `12798` de forma predeterminada. `0` desactiva el servicio Prometheus. |
| Endpoint del horario de líderes | `leaderScheduleEndpoint` | `--leader-schedule-endpoint` | `DINGO_LEADER_SCHEDULE_ENDPOINT` | `false` de forma predeterminada. Al activar este ajuste, Dingo registra `GET /leader/schedule` en el servicio HTTP de métricas. |

Cuando `leaderScheduleEndpoint` está activado, `GET /leader/schedule` devuelve los horarios de líderes persistidos para los pools productores locales con el formato `{"schedules":[...]}`. Dingo utiliza la época actual del ledger cuando se omite `epoch`; utiliza `?epoch=N` para seleccionar una época concreta. Cuando el ajuste está desactivado, Dingo no registra la ruta, por lo que las solicitudes devuelven HTTP `404`. Dingo devuelve HTTP `400` para parámetros `epoch` mal formados o repetidos, HTTP `503` cuando las fuentes de ejecución o de ciclo de vida no están disponibles, HTTP `404` cuando no existe un horario persistido para la época seleccionada y HTTP `500` cuando se producen fallos de almacenamiento.

El servicio de métricas utiliza HTTP sin cifrar. Dingo aplica controles de red cuando el tráfico atraviesa una red que no sea de confianza.

### Servicio de depuración pprof

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Fracción de muestreo de mutex | `debugMutexProfileFraction` | `--debug-mutex-profile-fraction` | `DINGO_DEBUG_MUTEX_PROFILE_FRACTION` | `0`, desactivada. Muestrea, en promedio, un evento de contención de mutex de cada `N` para el perfil pprof de mutex. |
| Tasa de perfilado de bloqueos | `debugBlockProfileRate` | `--debug-block-profile-rate` | `DINGO_DEBUG_BLOCK_PROFILE_RATE` | `0`, desactivada. Muestrea un evento de bloqueo por cada `N` nanosegundos bloqueado; `1` registra todos los eventos. |

Dingo solo activa ambos muestreos cuando `debugPort` es distinto de cero. Dingo ignora una tasa configurada sin un puerto de depuración activo y muestra una advertencia.

### Trazas

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Endpoint del recopilador | `tracingEndpoint` | `--tracing-endpoint` | `DINGO_TRACING_ENDPOINT` | Vacío de forma predeterminada. Establece la URL de un recopilador OTLP HTTP para activar las trazas. Si está vacío, `tracing` controla su activación y las variables estándar `OTEL_EXPORTER_OTLP_*` seleccionan el destino. |
| Nombre del servicio de trazas | `tracingServiceName` | `--tracing-service-name` | `DINGO_TRACING_SERVICE_NAME`, `OTEL_SERVICE_NAME` | Dingo utiliza primero `tracingServiceName` cuando se configura de forma explícita, después `OTEL_SERVICE_NAME` y finalmente `dingo`. Define el nombre del servicio de la telemetría exportada. |
| Proporción de muestreo | `tracingSampleRatio` | `--tracing-sample-ratio` | `DINGO_TRACING_SAMPLE_RATIO` | `1` de forma predeterminada. Admite valores de `0` a `1`, ambos incluidos. La validación rechaza los valores fuera de ese intervalo. |
| Pools que Dingo siempre muestrea | `tracingAlwaysSamplePools` | `--tracing-always-sample-pools` | `DINGO_TRACING_ALWAYS_SAMPLE_POOLS` | Lista vacía de forma predeterminada. Acepta identificadores de pool en Bech32, incluido Bech32 en mayúsculas, o hashes de clave hexadecimales de `56` caracteres. Dingo muestrea los bloques de los pools enumerados independientemente de `tracingSampleRatio`. |
| Atributos de recurso de OpenTelemetry | — | — | `OTEL_RESOURCE_ATTRIBUTES` | Dingo aplica a la telemetría exportada los atributos que puede analizar. Dingo avisa sobre las entradas que no puede analizar sin hacer fallar el inicio. |
| Exportador de registros OpenTelemetry | — | — | `OTEL_LOGS_EXPORTER` | Activa la exportación OTLP opcional de registros. Un valor vacío o `none` la desactiva. Dingo avisa sobre una configuración de exportador no válida en lugar de hacer fallar el inicio y mantiene disponibles los registros de salida estándar. |
| Exportador de métricas OpenTelemetry | — | — | `OTEL_METRICS_EXPORTER` | Activa la exportación OTLP opcional de las métricas del registro Prometheus. Un valor vacío o `none` la desactiva. Dingo avisa sobre una configuración de exportador no válida en lugar de hacer fallar el inicio; la exportación no altera el extremo Prometheus `/metrics`. |

### Conexión local confiable de nodo a cliente

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado | Validación y comportamiento |
| --- | --- | --- | --- | --- | --- |
| Tiempo de inactividad de NtC local confiable | `trustedNtCIdleTimeout` | `--trusted-ntc-idle-timeout` | `DINGO_TRUSTED_NTC_IDLE_TIMEOUT` | `0` | `0` desactiva el límite de inactividad. Un valor positivo establece la duración tras la que Dingo cierra una conexión local confiable inactiva. Dingo rechaza los valores negativos. |

### Socket del nodo

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y validación |
| --- | --- | --- | --- | --- |
| Modo de permisos del socket Cardano | `socketMode` | `--socket-mode` | `CARDANO_SOCKET_MODE` | `0600`. Introduce un modo octal para el socket Unix del nodo. |

Dingo aplica a `socketMode` y `dmq.socketMode` un valor predeterminado de `0600` independiente de `umask`. En Unix, Dingo rechaza los modos que permiten escritura a otros usuarios. El directorio padre de cada socket debe pertenecer al usuario actual o a root. Dingo acepta la escritura del grupo o de otros usuarios únicamente cuando el directorio tiene el `sticky bit`; rechaza un directorio padre escribible sin ese bit. Para corregirlo, ejecuta `chmod +t` o elimina el permiso de escritura del grupo y de otros usuarios.

### Configuración DMQ

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado | Validación y comportamiento |
| --- | --- | --- | --- | --- | --- |
| Activación | `dmq.enabled` | `--dmq-enabled` | `DINGO_DMQ_ENABLED` | `false` | Valor booleano; `false` desactiva la función. |
| Tema | `dmq.topic` | `--dmq-topic` | `DINGO_DMQ_TOPIC` | `mithril` | Si está activado, Dingo exige `mithril`; ningún otro valor es válido. |
| Identificador de red | `dmq.networkMagic` | `--dmq-network-magic` | `DINGO_DMQ_NETWORK_MAGIC` | Derivado del tema y la red Cardano si no se establece. | Si se omite, se deriva del tema y de la red Cardano. Un valor explícito lo sustituye. Debe configurarse si la red no tiene un valor predeterminado para el tema. |
| Ruta del socket | `dmq.socketPath` | `--dmq-socket-path` | `DINGO_DMQ_SOCKET_PATH` | `dingo-dmq.socket` | Si está activado, exige un valor no vacío y distinto de `socketPath` de Cardano. |
| TTL de los mensajes | `dmq.messageTtl` | `--dmq-message-ttl` | `DINGO_DMQ_MESSAGE_TTL` | `1800` segundos | Si está activado, exige un valor positivo no mayor que `9223372036` segundos. |
| Tamaño máximo del mempool | `dmq.maxMempoolSize` | `--dmq-max-mempool-size` | `DINGO_DMQ_MAX_MEMPOOL_SIZE` | `128` MB | Si está activado, exige un valor positivo no mayor que `8796093022207` MB. |
| Puerto de pares N2N | `dmq.n2nPort` | `--dmq-n2n-port` | `DINGO_DMQ_N2N_PORT` | `0` | `0` desactiva el puerto N2N. Un puerto distinto de cero activa la escucha entre nodos DMQ y la gestión de pares cuando `dmq.maxPeers` también es distinto de cero. |
| Dirección IPv4 de escucha | `dmq.listenAddress` | `--dmq-listen-address` | `DINGO_DMQ_LISTEN_ADDRESS` | `0.0.0.0` | Si `dmq.n2nPort` no es cero y se configura este campo, exige un literal IPv4. |
| Dirección IPv6 de escucha | `dmq.listenIpv6Address` | `--dmq-listen-ipv6-address` | `DINGO_DMQ_LISTEN_IPV6_ADDRESS` | `::` | Si `dmq.n2nPort` no es cero y se configura este campo, exige un literal IPv6. |
| Modo de permisos del socket DMQ | `dmq.socketMode` | `--dmq-socket-mode` | `DINGO_DMQ_SOCKET_MODE` | `0600` | Introduce un modo octal para el socket DMQ. |
| Archivo de topología DMQ | `dmq.topologyFile` | `--dmq-topology-file` | `DINGO_DMQ_TOPOLOGY_FILE` | Sin configurar | Si se configura, la ruta no puede incluir recorridos `..` y debe identificar un archivo regular existente. Dingo lo carga y valida antes de abrir el socket DMQ. |
| Mínimo de pares DMQ | `dmq.minPeers` | `--dmq-min-peers` | `DINGO_DMQ_MIN_PEERS` | `3` | Exige `dmq.minPeers <= dmq.maxPeers`; `0` permite no requerir pares. Solo las conexiones salientes cuentan para cumplir este mínimo; las conexiones entrantes no lo satisfacen. |
| Máximo de pares DMQ | `dmq.maxPeers` | `--dmq-max-peers` | `DINGO_DMQ_MAX_PEERS` | `10` | Exige `dmq.minPeers <= dmq.maxPeers`; `0` no permite pares cuando `minPeers` también es `0`. Limita el total de conexiones y reserva espacio para las conexiones salientes según `minPeers` y la valencia total de las raíces locales. |
| Intervalo mínimo entre mensajes del mismo pool | `dmq.minPoolMessageInterval` | `--dmq-min-pool-message-interval` | `DINGO_DMQ_MIN_POOL_MESSAGE_INTERVAL` | `60` segundos | `0` desactiva el espaciado. Un entero positivo establece el intervalo mínimo, en segundos, entre anuncios del mismo pool. Dingo rechaza los valores mayores que `9223372036` segundos. |

Dingo valida estos seis ajustes de pares al iniciar DMQ. Con `dmq.n2nPort: 0`, omite la validación de las direcciones de escucha. Si `dmq.n2nPort` no es cero, cada dirección debe utilizar su versión IP correspondiente. Cuando `dmq.n2nPort` y `dmq.maxPeers` son distintos de cero, Dingo escucha en las direcciones configuradas y el gestor mantiene los pares dentro de `dmq.minPeers` y `dmq.maxPeers`. El archivo de topología configurado proporciona pares al gestor, que intenta primero las raíces locales y después las raíces públicas. El tema activado también puede descubrir pares relay del ledger mediante registros SRV de DNS asociados al prefijo del tema.

La pila DMQ cuenta únicamente las conexiones salientes para alcanzar `dmq.minPeers`; las conexiones entrantes no satisfacen ese mínimo. Para admitir conexiones entrantes, la pila reserva el mayor valor entre `dmq.minPeers` y la valencia total de las raíces locales, sin superar `dmq.maxPeers`. La pila calcula internamente el límite de conexiones entrantes como la capacidad restante de `dmq.maxPeers`; Dingo no expone ese límite como un parámetro YAML, una opción CLI ni una variable de entorno. Cuando la reserva saliente alcanza `dmq.maxPeers`, la pila rechaza las nuevas conexiones entrantes.

Cuando se configura `dmq.topologyFile`, Dingo aplica estas reglas antes de abrir el socket DMQ:

- El archivo debe ser un objeto JSON de un máximo de `10 MiB`. Dingo rechaza el JSON mal formado, JSON `null` y las claves de objeto que solo difieran en mayúsculas y minúsculas.
- Cada punto de acceso de `localRoots` o `publicRoots` debe tener un host no vacío y un puerto entre `1` y `65535`. Dingo elimina los espacios alrededor del host y los corchetes IPv6.
- Una raíz utiliza `valency`, o `hotValency` como alias si falta `valency`. Si aparecen ambas, `valency` tiene prioridad. `warmValency` utiliza el mismo valor que `valency` de forma predeterminada y debe ser mayor o igual. La valencia puede superar el número de puntos de acceso.
- Dingo cuenta una vez cada combinación distinta de host y puerto. La comparación de nombres ignora mayúsculas, minúsculas y el punto final. Normaliza los literales IP sin resolver los nombres de host.
- Cuando `bootstrapPeers` o `peerSnapshotFile` contienen un valor, Dingo advierte y descarta ambos campos. También ignora `useLedgerAfterSlot`.

Dingo registra el número de pares distintos tras cargar el archivo y advierte si no contiene ninguno. Una topología no válida hace fallar el inicio antes de abrir el socket DMQ.

### Origen ImmutableDB

El ajuste `immutableDbPath` y el argumento posicional de `dingo load` aceptan un directorio local o una URL remota. Los orígenes remotos requieren `https://`; `http://` solo funciona con hosts de loopback. Dingo rechaza los destinos HTTPS privados o de uso especial en la URL inicial, tras cada redirección y en cada resolución DNS al conectarse. Las importaciones remotas ignoran los ajustes de proxy HTTP del entorno. Las raíces remotas deben proporcionar `tip.json` y tríadas numeradas de archivos `.chunk`, `.primary` y `.secondary`; se rechazan los datos publicados incompletos o con formato incorrecto. Dingo calcula límites agregados de transferencia, caché, datos temporales, espacio libre reservado y concurrencia según el rango de fragmentos solicitado. Si se supera un límite o falta espacio libre, la importación falla con un error y se eliminan los archivos temporales. Si la reproducción de confianza o el procesamiento fallan después de copiar bloques inmutables más allá de la punta aplicada del ledger, Dingo retrocede los bloques sin aplicar hasta esa punta antes de devolver el error original. La limpieza no deja bloques sin aplicar por delante del ledger. Si el backend rechaza el retroceso, se devuelven ambos errores y la base de datos requiere recuperación antes de otra carga. Consulta la guía de arranque y mantenimiento de datos para los requisitos de origen remoto, fragmentos e integridad.

### Corroboración de arranque Genesis

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Pares de corroboración | `genesisBootstrap.corroborationPeers` | `--genesis-bootstrap-corroboration-peers` | `DINGO_GENESIS_BOOTSTRAP_CORROBORATION_PEERS` | `0` de forma predeterminada. El valor predeterminado desactiva la barrera de corroboración. El operador debe configurar un valor positivo explícito cuando necesite exigir pares de corroboración antes de permitir que una fuente rápida impulse la selección Genesis. |
| Grupos de control de Genesis | `genesisBootstrap.controlGroups` | — | — | Dingo ya no proporciona grupos de control específicos de red de forma implícita. Los operadores deben configurar este campo explícitamente cuando necesiten un conjunto fijo de grupos de control. |
| ChainSync Jumping de Genesis | `genesisBootstrap.chainSyncJumping` | `--genesis-csj` | `DINGO_GENESIS_CSJ` | `true`, activado. Controla ChainSync Jumping mientras la selección Genesis está activa. |

En Musashi, una configuración Cardano con `ConsensusMode: PraosMode` desactiva la selección de cadena Genesis aunque `genesisBootstrap` esté activado y el nodo comience desde el origen sin punto de intersección. Dingo sigue la configuración Cardano en lugar de aplicar selección por densidad, corroboración o paciencia de Genesis.

### Validación histórica

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Validación histórica | `validateHistorical` | `--validate-historical` | `CARDANO_VALIDATE_HISTORICAL` | `true` de forma predeterminada. `false` omite la validación histórica completa, pero Dingo mantiene las comprobaciones del sobre de entrada y del contador del certificado operativo para bloques históricos recibidos de pares no confiables. Solo el replay confiable y el historial certificado por Mithril omiten esas comprobaciones. |

### Proveedor UTxO RPC

Configura explícitamente el host cuando el proveedor deba aceptar conexiones UTxO RPC desde otro host o interfaz.

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Host | `plugins.api.utxorpc.config.host` | — | — | `127.0.0.1` de forma predeterminada. El acceso remoto o desde fuera de loopback requiere un host explícito. |

### Proveedor Blockfrost

El proveedor integrado de Blockfrost escucha en loopback de forma predeterminada. Las solicitudes de solo lectura no están sujetas a los límites de admisión de modificaciones.

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y validación |
| --- | --- | --- | --- | --- |
| Host | `plugins.api.blockfrost.config.host` | — | — | `127.0.0.1` de forma predeterminada. Un valor explícitamente vacío utiliza el `bindAddr` raíz. Configura un host para exponer el proveedor en otra interfaz. |
| Token de autenticación | `plugins.api.blockfrost.config.authToken` | — | — | Entrada heredada que Dingo ignora y que no tiene efecto; no es obligatoria. El envío y la evaluación de transacciones aceptan solicitudes anónimas. |
| Modificaciones concurrentes globales | `plugins.api.blockfrost.config.maxConcurrentMutations` | — | — | Sin configurar o con `0`, no impone un límite. Un valor positivo activa el límite global para el envío y la evaluación de transacciones. |
| Modificaciones concurrentes por cliente | `plugins.api.blockfrost.config.maxConcurrentMutationsPerClient` | — | — | Sin configurar o con `0`, no impone un límite. Un valor positivo activa el límite por cliente. Un límite positivo por cliente puede coexistir con `maxConcurrentMutations: 0`; cuando el límite global es positivo, el límite por cliente no puede superarlo. |
| Listas de pools concurrentes globales | `plugins.api.blockfrost.config.maxConcurrentPoolLists` | — | — | Sin configurar o con `0`, no impone un límite. Un valor positivo limita las solicitudes simultáneas de `GET /api/v0/pools` y `GET /api/v0/pools/retiring`. |
| Listas de pools concurrentes por cliente | `plugins.api.blockfrost.config.maxConcurrentPoolListsPerClient` | — | — | Sin configurar o con `0`, no impone un límite. Un valor positivo limita las solicitudes simultáneas por cliente en esas dos rutas. Cuando el límite global es positivo, el límite por cliente no puede superarlo. |

Dingo no exige TLS para el acceso de modificación de Blockfrost. Antes de leer el cuerpo, aplica los límites de modificaciones que tengan un valor positivo. Si se agota un límite configurado y activo, devuelve HTTP `429` con `Retry-After: 1` sin leer el cuerpo.

Antes de procesar cada solicitud de lista de pools, Dingo aplica los límites de listas que tengan un valor positivo. Si se agota un límite habilitado, devuelve HTTP `429` con `Retry-After: 1`.

### Agente de usuario HTTP saliente compartido

El agente de usuario HTTP saliente compartido no tiene clave YAML ni opción CLI.

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Agente de usuario HTTP compartido | — | — | `DINGO_HTTP_USER_AGENT` | `dingo/<version> (<GOOS>/<GOARCH>)` de forma predeterminada. Dingo utiliza un valor válido de esta variable de entorno cuando se establece e ignora un valor no válido. Los ajustes de `userAgent` específicos de cada componente para metadatos fuera de la cadena y el registro de tokens tienen prioridad sobre este valor. |

### Duración de las instantáneas LocalStateQuery

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado | Validación y comportamiento |
| --- | --- | --- | --- | --- | --- |
| Duración máxima de una instantánea adquirida | `localStateQueryViewMaxLifetime` | `--local-state-query-view-max-lifetime` | `DINGO_LOCAL_STATE_QUERY_VIEW_MAX_LIFETIME` | `5m` | Usa una duración positiva, como `5m`. La validación de configuración o de inicio rechaza los valores no válidos, cero o negativos. Al alcanzar el límite, Dingo cierra la instantánea retenida. La siguiente consulta la reabre en el punto adquirido y responde desde ella; las adquisiciones de punta utilizan sus puntas capturadas. Si un retroceso o la poda eliminan el punto adquirido, Dingo no puede reabrirla y cierra la conexión. |

### Sincronización de Mithril y backend

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Sincronización Mithril gestionada | `mithril.enabled` | `--mithril-enabled` | `DINGO_MITHRIL_ENABLED` | `false`, desactivada. En `serve` con almacenamiento core puede sincronizar desde una punta certificada de Mithril v2 y recurrir a Ouroboros si falla. El comando independiente `dingo mithril sync` funciona independientemente de este ajuste. |
| Ventana de fragmentos inmutables | `mithril.windowChunks` | `--mithril-window-chunks` | `DINGO_MITHRIL_WINDOW_CHUNKS` | `64` de forma predeterminada; `0` también selecciona `64`. Limita el número de archivos de fragmentos inmutables que Dingo conserva en disco mientras lee archivos certificados para restaurar los bytes de las salidas importadas durante la sincronización Mithril gestionada, la puesta al día de `dingo mithril sync` y la reimportación del estado del ledger. Con Mithril gestionada por el nodo, debe ser al menos igual que `mithril.batchChunks`. |
| Descargas simultáneas de fragmentos inmutables | `mithril.downloadWorkers` | `--mithril-download-workers` | `DINGO_MITHRIL_DOWNLOAD_WORKERS` | `16` de forma predeterminada. Establece el número de descargas simultáneas de fragmentos inmutables durante la sincronización Mithril gestionada, la puesta al día de `dingo mithril sync` y la reimportación del estado del ledger. Con Mithril gestionada por el nodo, debe ser al menos `1`. |
| Limpieza después de cargar Mithril | `mithril.cleanupAfterLoad` | `--mithril-cleanup-after-load` | `DINGO_MITHRIL_CLEANUP` | `true`. Después de que Dingo confirma de forma duradera cada lote de bloques, retira los fragmentos extraídos anteriores y conserva como ancla el fragmento que contiene el bloque comprometido más reciente. Si la sincronización se interrumpe, Dingo reanuda desde el primer fragmento conservado mediante el marcador interno `mithril_immutable_retired_below`; este marcador solo sirve para reanudar y no requiere edición manual. |
| Backend de artefactos Mithril | `mithril.backend` | `--mithril-backend` | `DINGO_MITHRIL_BACKEND` | `v2`; un valor vacío también selecciona `v2`. Dingo rechaza `v1` y sus rutas CLI. El backend v2 utiliza artefactos incrementales de bases de datos Cardano y requiere estado auxiliar del ledger y resúmenes de inmutables verificados durante el arranque. La estructura v2 es la referencia autoritativa. |
| Resumen fijado de Mithril | `mithril.pinnedDigest` | `--mithril-pinned-digest` | `DINGO_MITHRIL_PINNED_DIGEST` | Vacío de forma predeterminada. Si se configura para un arranque nuevo, debe identificar un artefacto v2 de base de datos Cardano. Dingo rechaza las fijaciones y resúmenes de instantáneas v1. |

Cuando el nodo utiliza Mithril gestionada por el nodo, Dingo comprueba estos ajustes durante el arranque: `mithril.batchChunks` debe ser al menos `1`; `mithril.windowChunks` debe ser al menos igual que `mithril.batchChunks`; `mithril.downloadWorkers` debe ser al menos `1`; y `mithril.checkInterval` y `mithril.retryBackoff` deben ser positivos. Dingo rechaza el arranque cuando alguno de estos valores no cumple su regla.

Con Mithril gestionada por el nodo, Dingo también rechaza el arranque si `historyExpiry.enabled` está activado junto con un `IndexerDB` en modo de almacenamiento `api`.

Las importaciones de estados del ledger admiten Conway y las eras posteriores, además de instantáneas de Babbage que no tengan una actualización de parámetros de protocolo pendiente ni recompensas instantáneas o delegaciones de génesis pendientes, cuyo contenido pre-Conway sea legible y cuyos delegados de génesis registrados coincidan con el génesis de Shelley cuando esté disponible la configuración del nodo. Dingo rechaza los estados pre-Conway que no cumplen estas condiciones antes de realizar cualquier escritura parcial y devuelve `ErrPreConwaySnapshotUnsupported`. Para el procedimiento de reproducción de un estado rechazado durante un arranque nuevo de Mithril, consulta la guía de arranque y mantenimiento de datos.

### Firmante Mithril

`mithril.signer` agrupa los ajustes del firmante. `dingo serve` inicia el firmante cuando está habilitado; los comandos de una sola ejecución no lo inician, aunque compartan el archivo de configuración.

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y validación |
| --- | --- | --- | --- | --- |
| Activación del firmante | `mithril.signer.enabled` | `--mithril-signer-enabled` | `DINGO_MITHRIL_SIGNER_ENABLED` | `false`, desactivada. |
| Clave de firma KES | `mithril.signer.kesKey` | `--mithril-signer-kes-key` | `DINGO_MITHRIL_SIGNER_KES_KEY` | Vacía de forma predeterminada. Es obligatoria cuando el firmante está habilitado y debe identificar un archivo regular. Cuando se activa la producción de bloques, debe ser la clave `shelleyKesKey` de un pool productor del nodo. |
| Certificado operativo | `mithril.signer.operationalCert` | `--mithril-signer-operational-cert` | `DINGO_MITHRIL_SIGNER_OPERATIONAL_CERT` | Vacío de forma predeterminada. Es obligatorio cuando el firmante está habilitado y debe identificar un archivo regular. Cuando se activa la producción de bloques, debe ser el certificado `shelleyOperationalCertificate` del mismo pool productor que la clave KES. |
| Clave pública cold | `mithril.signer.coldVkey` | `--mithril-signer-cold-vkey` | `DINGO_MITHRIL_SIGNER_COLD_VKEY` | Vacía de forma predeterminada. Es obligatoria cuando el firmante está habilitado y debe identificar un archivo regular. |
| Clave STM del firmante | `mithril.signer.stmKey` | `--mithril-signer-stm-key` | `DINGO_MITHRIL_SIGNER_STM_KEY` | Vacía de forma predeterminada y obligatoria cuando el firmante está habilitado. Dingo la crea durante el primer inicio del firmante; conserva el archivo porque el agregador registra su clave pública. |
| Endpoint del agregador | `mithril.signer.aggregatorEndpoint` | `--mithril-signer-aggregator-endpoint` | `DINGO_MITHRIL_SIGNER_AGGREGATOR_ENDPOINT` | Vacío de forma predeterminada. Dingo utiliza este endpoint; si está vacío, utiliza `mithril.aggregatorUrl` y después el endpoint predeterminado de la red. Debe servir la API del agregador Mithril de referencia, no la del agregador propio de Dingo. Usa `https`; `http` solo es válido cuando `mithril.allowInsecureHttp` está activado. No puede incluir información de usuario, consulta ni fragmento. |

Cuando `mithril.signer.enabled` está activado, Dingo requiere las cuatro rutas de `kesKey`, `operationalCert`, `coldVkey` y `stmKey`. La configuración del firmante debe situar esas rutas fuera de `databasePath`, porque una restauración de la base de datos puede eliminar ese directorio.

### Límite de descarga de Mithril

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Límite comprimido por objeto Mithril | `mithril.downloadMaxBytes` | `--mithril-download-max-bytes` | `DINGO_MITHRIL_DOWNLOAD_MAX_BYTES` | `0` utiliza los límites integrados por objeto. Un valor positivo sustituye el límite de cada objeto descargado. La validación de configuración o de inicio rechaza los valores negativos. |

Cuando `mithril.downloadMaxBytes` es `0`, Dingo utiliza estos límites integrados de tamaño comprimido:

| Objeto Mithril | Límite incorporado |
| --- | --- |
| Archivo inmutable v2 | `1 GiB` |
| Lista de resúmenes v2 | `256 MiB` |
| Datos auxiliares v2 | `64 GiB` |

### Servidor de artefactos Mithril

Los ajustes de `mithril.server` controlan `dingo mithril snapshot create` y `dingo mithril serve`. La lectura de los artefactos de instantáneas es pública. El registro de firmantes y el cierre del registro del agregador aceptan solicitudes anónimas. Dingo conserva `mithril.server.aggregator.operatorTokenFile` y sus entradas CLI y de entorno por compatibilidad, pero ignora sus valores y no exige el token. El agregador no exige TLS. Establece `mithril.server.publicBaseUrl` en el origen público de las descargas.

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Puerto del servidor de artefactos | `mithril.server.port` | `--mithril-server-port` | `DINGO_MITHRIL_SERVER_PORT` | `8081`. `dingo mithril serve` escucha en este puerto y en el `bindAddr` raíz. |
| Origen público de las instantáneas | `mithril.server.publicBaseUrl` | `--mithril-server-public-base-url` | `DINGO_MITHRIL_SERVER_PUBLIC_BASE_URL` | Obligatorio para `dingo mithril serve`. Acepta un origen absoluto HTTP o HTTPS sin credenciales, ruta, consulta ni fragmento. |
| Almacén de artefactos | `mithril.server.artifactStore` | `--mithril-server-artifact-store` | `DINGO_MITHRIL_SERVER_ARTIFACT_STORE` | Vacío. Configura un directorio, `s3://bucket/prefix/` o `gcs://bucket/prefix/`. Los almacenes S3 y GCS requieren que todo prefijo no vacío termine en `/`. Los dos últimos requieren una compilación con `dingo_extra_plugins`. |
| URL base de redirección | `mithril.server.redirectBaseUrl` | `--mithril-server-redirect-base-url` | `DINGO_MITHRIL_SERVER_REDIRECT_BASE_URL` | Vacía. Si se configura, las solicitudes de archivos se redirigen a esta URL base más la clave del objeto, en lugar de transmitir el objeto. Úsala solo si los objetos remotos son públicos. |
| Retención de instantáneas | `mithril.server.keepSnapshots` | `--mithril-server-keep-snapshots` | `DINGO_MITHRIL_SERVER_KEEP_SNAPSHOTS` | `0` conserva todas las instantáneas producidas. Un valor positivo conserva esa cantidad de las más recientes. |
| Clave de firma auxiliar | `mithril.server.ancillarySigningKeyFile` | `--mithril-server-ancillary-signing-key-file` | `DINGO_MITHRIL_SERVER_ANCILLARY_SIGNING_KEY_FILE` | Vacío. Configura la clave Ed25519 de Mithril en formato JSON hexadecimal que firma cada manifiesto auxiliar. |
| TLS del servidor de artefactos | `mithril.server.tlsEnabled` | `--mithril-server-tls-enabled` | `DINGO_MITHRIL_SERVER_TLS_ENABLED` | `false`. Si se activa, utiliza `tlsCertFilePath` y `tlsKeyFilePath` compartidos. |
| Endpoints del agregador | `mithril.server.aggregator.enabled` | `--mithril-aggregator-enabled` | `DINGO_MITHRIL_AGGREGATOR_ENABLED` | `false`. Activa el registro de firmantes, la recopilación de firmas y la certificación de instantáneas. |
| Época de registro de firmantes | `mithril.server.aggregator.epoch` | `--mithril-aggregator-epoch` | `DINGO_MITHRIL_AGGREGATOR_EPOCH` | `0` no selecciona una época utilizable; configura al menos `1` al activar el agregador. El certificado de génesis utiliza la época anterior. |
| Quórum STM | `mithril.server.aggregator.k` | `--mithril-aggregator-k` | `DINGO_MITHRIL_AGGREGATOR_K` | `0` hasta configurarlo. Debe ser positivo y no superar `m`. |
| Tamaño de la lotería STM | `mithril.server.aggregator.m` | `--mithril-aggregator-m` | `DINGO_MITHRIL_AGGREGATOR_M` | `0` hasta configurarlo. Debe ser positivo si el agregador está activo. |
| Probabilidad de victoria STM | `mithril.server.aggregator.phiF` | `--mithril-aggregator-phi-f` | `DINGO_MITHRIL_AGGREGATOR_PHI_F` | `0` hasta configurarlo. Debe ser mayor que `0` y menor o igual que `1`. |
| Clave de firma de génesis del agregador | `mithril.server.aggregator.genesisSigningKeyFile` | `--mithril-aggregator-genesis-signing-key-file` | `DINGO_MITHRIL_AGGREGATOR_GENESIS_SIGNING_KEY_FILE` | Obligatoria si el agregador está activo. Configura una clave Ed25519 de Mithril en formato JSON hexadecimal. |
| Token del operador del agregador | `mithril.server.aggregator.operatorTokenFile` | `--mithril-aggregator-operator-token-file` | `DINGO_MITHRIL_AGGREGATOR_OPERATOR_TOKEN_FILE` | Entrada heredada que Dingo ignora y que no tiene efecto. No es obligatoria y no requiere un archivo con un token. |

### Validación del almacenamiento de metadatos SQLite

Cuando `plugins.storage.metadata.provider` es `sqlite`, o se omite y Dingo utiliza `sqlite` de forma predeterminada, la raíz `databasePath` no puede estar vacía. Dingo rechaza el inicio si está vacía en cualquiera de esos casos.

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Caché de escritura de metadatos SQLite | `plugins.storage.metadata.config.writeCacheSizeMb` | — | `DINGO_PLUGINS_STORAGE_METADATA_CONFIG_WRITE_CACHE_SIZE_MB` | `128 MiB` en almacenamiento `core`. En el almacén API completo, el valor predeterminado es la memoria del host dividida entre `16`, limitada entre `256 MiB` y `2048 MiB`. El perfil parcial `datum_index` de IndexerDB conserva `256 MiB`, aunque se abra en modo API. |

Si se omite `writeCacheSizeMb` o se establece en `0`, Dingo utiliza el valor predeterminado correspondiente. Un valor explícito sustituye ese valor predeterminado.

En Linux, Dingo calcula la memoria del host con la menor de la memoria física y el límite de memoria de cgroup, incluidos los límites de los cgroups antecesores. Utiliza el límite `memory.max` de cgroup v2 o `memory.limit_in_bytes` de cgroup v1. En plataformas distintas de Linux o cuando no puede determinar la memoria, Dingo utiliza el mínimo de `256 MiB` para el almacén API completo.

### TLS de los metadatos SQL

Las conexiones PostgreSQL generadas por el proveedor utilizan `sslMode: verify-full` de forma predeterminada para verificar el certificado y el nombre del servidor. Las conexiones MySQL generadas utilizan `tls=true` si no se establece `sslMode` y el host no es de loopback; `localhost`, `127.0.0.1` y `::1` están exentos. Un `dsn` explícito tiene prioridad y evita estos valores predeterminados generados.

Las operaciones de instantánea y restauración MySQL rechazan `tls=skip-verify` en lugar de degradar la conexión a TLS oportunista. Utiliza un modo explícito admitido, como `tls=false`, `tls=true` o `tls=preferred`, si la operación requiere otra configuración.

### Token de autorización de Midnight

Configura los campos de token de autorización de Midnight bajo `midnight` cuando el registro deba utilizar una política y un activo concretos.

| Configuración | Clave YAML | Valor predeterminado | Validación y comportamiento |
| --- | --- | --- | --- |
| Política del token de autorización | `midnight.authTokenPolicyId` | Vacío | Debe tener exactamente 56 caracteres hexadecimales y decodificar a 28 bytes. |
| Nombre de activo del token de autorización | `midnight.authTokenAssetName` | Vacío | Dingo lo utiliza junto con el identificador de política al validar el token de autorización. |

Establece ambos campos o deja ambos vacíos. Un par incompleto hace fallar la validación de configuración y de inicio. Cuando están configurados, Dingo solo acepta un token si el identificador de política y el nombre del activo coinciden exactamente.

### Recolección del registro de valores Badger

Configura estas claves YAML bajo `plugins.storage.blob.config` para el proveedor Badger. No añaden opciones CLI ni variables de entorno de nivel superior.

Dingo utiliza `1 MiB` como valor predeterminado de `plugins.storage.blob.config.valueThreshold`, salvo durante `sync` en modo core y la sincronización Mithril, donde utiliza `1 KiB`. Un valor YAML explícito sustituye cualquiera de esos valores, incluido un `0` explícito.

| Configuración | Clave YAML del proveedor | Valor predeterminado | Validación y comportamiento |
| --- | --- | --- | --- |
| Caché de bloques | `plugins.storage.blob.config.blockCacheSize` | `0` en almacenamiento `core`; `256 MiB` en modo API. | Configura el tamaño de la caché de bloques en bytes. No existen opción CLI ni variable de entorno de nivel superior. |
| Caché de índices | `plugins.storage.blob.config.indexCacheSize` | `0` en almacenamiento `core` y en modo API. | Configura el tamaño de la caché de índices en bytes. No existen opción CLI ni variable de entorno de nivel superior. |
| Compresión | `plugins.storage.blob.config.compression` | Desactivada en almacenamiento `core`; activada en modo API. | En Badger en disco, la compresión requiere un `blockCacheSize` positivo. `blockCacheSize: 0` hace fallar la carga de la configuración cuando la compresión está activada. Los valores cero de las cachés siguen siendo válidos cuando la compresión está desactivada. |
| Tamaño de memtable | `plugins.storage.blob.config.memTableSize` | `512 MiB` únicamente en almacenamiento `core` y ejecución `sync`; las demás combinaciones utilizan `128 MiB` cuando se omite o vale `0`. | Configura un número de bytes. Un valor explícito sustituye el predeterminado integrado. No existen opción CLI ni variable de entorno de nivel superior. |
| Intervalo de GC del registro de valores | `plugins.storage.blob.config.gcInterval` | `5m` | Un intervalo cero selecciona `5m`. Se rechazan los intervalos negativos. |
| Proporción de descarte de GC | `plugins.storage.blob.config.gcDiscardRatio` | `0.5` | Debe ser estrictamente mayor que `0` y menor que `1`. |

Dingo mantiene desactivada la recolección del registro de valores tanto en `load` como en `sync`, aunque `plugins.storage.blob.config.gc` esté establecido en `true`.

### Límite de pausa de las instantáneas de base de datos

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado | Validación y alcance |
| --- | --- | --- | --- | --- | --- |
| Límite de pausa de commit de instantáneas | `databaseLifecycle.snapshotMaxCommitPause` | `--db-snapshot-max-commit-pause` | `DINGO_DB_LIFECYCLE_SNAPSHOT_MAX_COMMIT_PAUSE` | `30s`; `0s` elimina el límite. | Admite una duración no negativa; la validación rechaza valores negativos. Un valor positivo limita las instantáneas manuales sin conexión, en vivo y automáticas de límite de época después de adquirir la barrera de commit. Si se supera, cancela la instantánea, elimina la salida parcial y devuelve un error que envuelve `ErrCommitPauseExceeded`. |

### Directorio de instantáneas de base de datos

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y requisitos |
| --- | --- | --- | --- | --- |
| Directorio local de instantáneas | `databaseLifecycle.snapshotDir` | `--db-snapshot-dir` | — | Vacío de forma predeterminada. Cuando se configura, Dingo valida que el directorio sea propiedad del usuario que ejecuta el proceso o de root en Unix y que pueda escribirse; fija permisos privados `0700`. Las carpetas de instantáneas utilizan `0700` y sus archivos `0600`. En Windows, Dingo aplica una ACL protegida de propietario único. |

### Destinos cloud de instantáneas de base de datos

| Configuración | Clave YAML | Validación y comportamiento |
| --- | --- | --- |
| Destino cloud de instantáneas | `databaseLifecycle.snapshotCloudDestination` | Destino opcional de las copias de instantáneas en la nube. |
| Prefijo del destino cloud de instantáneas | `databaseLifecycle.snapshotCloudDestinationPrefix` | Prefijo opcional de los objetos de las copias de instantáneas en la nube. Todo prefijo no vacío para objetos de S3 y GCS debe terminar en `/`. Los operadores deben renombrar los objetos heredados escritos con un prefijo sin `/` de `foo<clave-hexadecimal>` a `foo/<clave-hexadecimal>` antes de migrar o como parte de la migración. |

En una implementación con varias cadenas, Dingo rechaza la configuración cuando dos cadenas usan el mismo bucket y uno de los prefijos de objeto es igual al otro o contiene al otro respetando un límite de segmento de ruta. Los prefijos que solo comparten el texto inicial, como `snapshots/a` y `snapshots/ab`, no se consideran solapados.

### Clave de confianza de las instantáneas de base de datos

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y validación |
| --- | --- | --- | --- | --- |
| Archivo de clave de confianza | `databaseLifecycle.snapshotTrustKeyFile` | `--db-snapshot-trust-key-file` | `DINGO_DB_LIFECYCLE_SNAPSHOT_TRUST_KEY_FILE` | Vacío de forma predeterminada. Debe ser un archivo regular, sin enlace simbólico, de al menos 16 bytes y no más de 1024 bytes. |

En Unix, el archivo debe pertenecer al usuario actual y no conceder acceso al grupo ni a otros usuarios. Windows admite al usuario actual o a `BUILTIN\Administrators` como propietario si el proceso pertenece a ese grupo. La DACL solo puede incluir al propietario, `Administrators`, `SYSTEM`, `Creator Owner` y `Owner Rights`, además de la ACE local restringida de `Administrator` cuando `Administrators` sea el propietario. Dingo rechaza los archivos no válidos al autenticar instantáneas y en cualquier operación de ciclo de vida que necesite la clave.

Al activar la duplicación de instantáneas en la nube, proporciona una clave de confianza válida. Dingo rechaza las instantáneas heredadas no firmadas para la duplicación en la nube; no las firma automáticamente.

Las restauraciones locales sin una clave de confianza requieren un directorio de instantáneas privado y de confianza en Unix, y un manifiesto autenticado en Windows. Consulta la guía de arranque y mantenimiento de datos para realizar las comprobaciones operativas necesarias.

### Servicio remoto de ciclo de vida de Bark

El servicio remoto de ciclo de vida de Bark está desactivado de forma predeterminada. Al activarlo, ofrece `Stop`, `Restart` y `GetStatus`. Bark escucha en `127.0.0.1` de forma predeterminada cuando se monta este servicio; configura `barkHost` para exponerlo en otra interfaz. Bark permite autorizar de forma opcional las llamadas privilegiadas mediante huellas de certificados o nombres comunes de certificados de cliente.

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y requisitos |
| --- | --- | --- | --- | --- |
| Activar el servicio de ciclo de vida | `barkLifecycleEnabled` | `--bark-lifecycle-enabled` | `DINGO_BARK_LIFECYCLE_ENABLED` | `false`. Requiere `barkPort` distinto de cero. Los archivos de certificado y clave TLS son opcionales cuando las listas de huellas y nombres comunes de ciclo de vida están vacías. |
| Archivo de certificado TLS de Bark | `barkTlsCertFilePath` | `--bark-tls-cert-file-path` | `DINGO_BARK_TLS_CERT_FILE_PATH` | Vacío. Certificado TLS dedicado para Bark. Debe configurarse junto con `barkTlsKeyFilePath`; cuando ambos aparecen en la configuración, este par tiene prioridad sobre `tlsCertFilePath`/`tlsKeyFilePath`. Bark vuelve a leerlo para las nuevas negociaciones TLS. |
| Archivo de clave TLS de Bark | `barkTlsKeyFilePath` | `--bark-tls-key-file-path` | `DINGO_BARK_TLS_KEY_FILE_PATH` | Vacío. Clave privada que corresponde a `barkTlsCertFilePath`. El par dedicado debe estar completo; si no se configura, Bark utiliza el par TLS compartido. |
| Archivo de CA de cliente de Bark | `barkClientCaFilePath` | `--bark-client-ca-file-path` | `DINGO_BARK_CLIENT_CA_FILE_PATH` | Vacío. Paquete PEM de CA para verificar certificados de cliente de `DatabaseService`, `LifecycleService` y `EventService`. Dingo lo requiere junto con un par TLS de servidor cuando una lista de autorización no vacía protege un servicio. El paquete debe contener al menos un bloque PEM `CERTIFICATE` que Dingo pueda analizar; Dingo rechaza cualquier bloque de otro tipo o que no pueda analizar. El paquete verifica certificados, pero no autoriza por sí solo a ningún llamador. Bark vuelve a leerlo para las nuevas negociaciones TLS. |
| Certificados de operador de `DatabaseService` | `barkOperatorCertificateFingerprints` | `--bark-operator-certificate-fingerprints` | `DINGO_BARK_OPERATOR_CERTIFICATE_FINGERPRINTS` | Lista vacía de forma predeterminada. Cuando la lista contiene valores, Dingo limita `DatabaseService` a certificados de cliente verificados por la CA cuyas huellas aparecen en la lista. Las huellas de esta lista solo autorizan `DatabaseService`; una lista vacía, junto con la lista de nombres comunes vacía, mantiene el acceso anónimo. |
| Nombres comunes de operadores de `DatabaseService` | `barkOperatorClientCommonNames` | `--bark-operator-client-common-names` | `DINGO_BARK_OPERATOR_CLIENT_COMMON_NAMES` | Lista vacía de forma predeterminada. Dingo limita `DatabaseService` a certificados verificados por la CA cuyo nombre común aparece en la lista. La autorización por nombre común exige que el sujeto de la hoja contenga únicamente un nombre común no vacío y que el uso extendido de clave incluya explícitamente autenticación de cliente. |
| Certificados de operadores de ciclo de vida | `barkLifecycleOperatorCertificateFingerprints` | `--bark-lifecycle-operator-certificate-fingerprints` | `DINGO_BARK_LIFECYCLE_OPERATOR_CERTIFICATE_FINGERPRINTS` | Lista vacía de forma predeterminada. Cuando la lista contiene valores, Dingo limita `LifecycleService` a certificados de cliente verificados por la CA cuyas huellas aparecen en la lista. Las huellas de esta lista solo autorizan `LifecycleService`; una lista vacía, junto con la lista de nombres comunes vacía, mantiene el acceso anónimo. |
| Nombres comunes de operadores de ciclo de vida | `barkLifecycleOperatorClientCommonNames` | `--bark-lifecycle-operator-client-common-names` | `DINGO_BARK_LIFECYCLE_OPERATOR_CLIENT_COMMON_NAMES` | Lista vacía de forma predeterminada. Dingo limita `LifecycleService` a certificados verificados por la CA cuyo nombre común aparece en la lista. La autorización por nombre común exige que el sujeto de la hoja contenga únicamente un nombre común no vacío y que el uso extendido de clave incluya explícitamente autenticación de cliente. |
| Archivo de certificado TLS compartido | `tlsCertFilePath` | `--tls-cert-file-path` | `TLS_CERT_FILE_PATH` | Vacío. Certificado TLS de servidor que Bark utiliza cuando no se configura el par dedicado. Dingo lo requiere junto con `tlsKeyFilePath` cuando una lista de autorización no vacía protege un servicio; en los demás casos, TLS es opcional. |
| Archivo de clave TLS compartida | `tlsKeyFilePath` | `--tls-key-file-path` | `TLS_KEY_FILE_PATH` | Vacío. Clave privada TLS que corresponde a `tlsCertFilePath` cuando Bark utiliza el par compartido. |
| Huellas de certificados para publicar eventos | `barkEventPublishOperatorCertificateFingerprints` | `--bark-event-publish-operator-certificate-fingerprints` | `DINGO_BARK_EVENT_PUBLISH_OPERATOR_CERTIFICATE_FINGERPRINTS` | Lista vacía de forma predeterminada. Cuando contiene valores, limita únicamente `EventService.Publish` y `EventService.PublishBatch` a certificados de cliente verificados por la CA cuyas huellas aparecen en la lista. Las suscripciones y las llamadas de esquema no utilizan esta lista. |
| Nombres comunes para publicar eventos | `barkEventPublishOperatorClientCommonNames` | `--bark-event-publish-operator-client-common-names` | `DINGO_BARK_EVENT_PUBLISH_OPERATOR_CLIENT_COMMON_NAMES` | Lista vacía de forma predeterminada. Cuando contiene valores, limita únicamente `EventService.Publish` y `EventService.PublishBatch` a certificados verificados por la CA cuyo nombre común aparece en la lista. La autorización por nombre común exige un sujeto de hoja con un único nombre común no vacío y un uso extendido de clave que incluya explícitamente autenticación de cliente. |
| Direcciones privadas o especiales para descargas | `barkBlockDownloadAllowPrivateAddresses` | `--bark-block-download-allow-private-addresses` | `DINGO_BARK_BLOCK_DOWNLOAD_ALLOW_PRIVATE_ADDRESSES` | `false`. Con `true`, permite direcciones resueltas privadas o de uso especial para las descargas de bloques Bark. Mantiene la lista de orígenes permitidos, HTTPS, la validación de redirecciones y la desactivación de proxies. Solo afecta a las descargas, no al tráfico RPC. |

De forma predeterminada, `DatabaseService`, `LifecycleService` y las operaciones de publicación de `EventService` aceptan llamadores anónimos; `ArchiveService`, las suscripciones de `EventService` y las llamadas de esquema también permanecen anónimas. Una huella o un nombre común configurado para un servicio activa la autorización mTLS opcional solo para ese servicio: la lista de `DatabaseService` no autoriza `LifecycleService`, las listas de `LifecycleService` no autorizan `DatabaseService` y las listas de publicación no restringen las lecturas, suscripciones ni el esquema de `EventService`. Cuando cualquier lista de autorización no está vacía, Dingo exige un par TLS de servidor completo y `barkClientCaFilePath`; el par dedicado de Bark tiene prioridad sobre el par compartido. Si falta un requisito o el contenido de la CA no es válido, Dingo rechaza el inicio.

Las huellas son valores SHA-256 de los bytes DER del certificado de cliente; Dingo acepta hexadecimal en mayúsculas o minúsculas y con dos puntos opcionales, y rechaza valores mal formados o de tamaño incorrecto. La autorización por nombre común solo acepta un certificado cuya CA haya verificado y cuya hoja tenga un único nombre común no vacío, sin otros atributos de sujeto, además del uso extendido de clave explícito para autenticación de cliente. Una CA por sí sola verifica certificados, pero no autoriza a un llamador. Bark vuelve a cargar el par de claves TLS y el paquete de CA cuando cambian en disco; las nuevas negociaciones TLS utilizan el material actualizado sin reiniciar el nodo. Si la recarga falla, Bark conserva el último material válido.

`barkLifecycleEnabled` sigue requiriendo un `barkPort` distinto de cero; TLS sigue siendo opcional cuando no se configura una lista de autorización. `Restart` solo está disponible en Unix; las demás plataformas devuelven un error de operación no admitida.

### Presupuestos de consulta de archivos Bark

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y validación |
| --- | --- | --- | --- | --- |
| Consultas globales de archivo por segundo | `barkArchiveLookupsPerSecond` | `--bark-archive-lookups-per-second` | `DINGO_BARK_ARCHIVE_LOOKUPS_PER_SECOND` | Sin configurar o con `0`, no impone un límite. Un valor positivo limita las consultas de todos los llamadores anónimos de `ArchiveService`. Se rechazan los valores negativos. |
| Consultas de archivo por llamador y segundo | `barkArchiveCallerLookupsPerSecond` | `--bark-archive-caller-lookups-per-second` | `DINGO_BARK_ARCHIVE_CALLER_LOOKUPS_PER_SECOND` | Sin configurar o con `0`, no impone un límite. Un valor positivo limita las consultas de un llamador identificado por dirección IPv4 o prefijo IPv6 `/64`. Se rechazan los valores negativos. |

Dingo cobra en ambos presupuestos un cargo base por cada referencia de `FetchBlock`. Cuando el lote contiene referencias por altura, reserva por adelantado en ambos presupuestos, una sola vez, el coste de resolver el límite superior (`66` unidades de consulta). Después, reserva en ambos presupuestos el trabajo de búsqueda binaria de cada referencia según el límite resuelto. Los reintentos por un tramo final obsoleto del índice y los saltos de entradas interiores obsoletas también reservan por adelantado, en ambos presupuestos, el coste de cada operación. Si alguno de los dos presupuestos no cubre el siguiente trabajo, Dingo rechaza la solicitud con `RESOURCE_EXHAUSTED` antes de iniciar la resolución, búsqueda o lectura correspondiente del archivo o del almacenamiento en nube. Los lotes grandes que contienen referencias por altura pueden necesitar dividirse.

### Secretos y entradas de paridad desde archivos

Las entradas desde archivos son alternativas a los valores literales. Se aplica la misma prioridad de CLI, entorno, YAML y valores predeterminados descrita anteriormente. Dingo rechaza una fuente que establezca simultáneamente la forma literal y la forma de archivo.

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Clave API de paridad Koios de Dingo | `koiosParity.apiKey` | Eliminada; no válida: `--koios-parity-api-key` | `DINGO_KOIOS_PARITY_API_KEY` | Vacía de forma predeterminada. YAML y esta variable de entorno siguen aceptando claves API literales. |
| Archivo de clave API de paridad Koios de Dingo | `koiosParity.apiKeyFile` | `--koios-parity-api-key-file` | `DINGO_KOIOS_PARITY_API_KEY_FILE` | Vacío de forma predeterminada. La entrada CLI utiliza esta opción respaldada por archivo. El archivo se lee como una cadena de clave API. |
| Modo estricto de paridad Koios | `koiosParity.strict` | `--koios-parity-strict` | `DINGO_KOIOS_PARITY_STRICT` | Al activarlo, un HTTP `429` de cuota diaria de Koios con el mensaje `Exceeded Tier Limit` no detiene el nodo. Dingo registra `ERROR` y reintenta según el calendario `ERROR` hasta que se restablece la cuota, incluso durante el muestreo de información de transacciones. Si no puede persistir el estado `ERROR`, el fallo sigue siendo fatal. |
| Archivo de campo genérico de configuración de plugins | — | — | `DINGO_PLUGINS_<CAPABILITY>_CONFIG_<FIELD>_FILE` | Sustituye a `DINGO_PLUGINS_<CAPABILITY>_CONFIG_<FIELD>`. Dingo lee el archivo como una cadena de texto, sin interpretarlo como YAML. |
| Archivo de clave API de `koios-parity` | — | `--api-key-file` | `KOIOS_API_KEY_FILE` | Sustituye a `--api-key` o `KOIOS_API_KEY`. Las opciones CLI tienen prioridad sobre las variables de entorno. |
| Archivo de DSN de metadatos de `koios-parity` | — | `--metadata-dsn-file` | — | Sustituye a `--metadata-dsn`. Aporta la cadena de conexión como texto. |
| Archivo de clave Koios de `node-parity from-genesis` | — | `--koios-api-key-file` | — | Sustituye a `--koios-api-key`. Aporta la clave API de la solicitud Koios. |
| Tamaño de lote de transacciones de `node-parity from-genesis` | — | `--koios-tx-info-batch-size` | — | `40` de forma predeterminada. Solo `node-parity from-genesis` admite esta opción. Controla el número de hashes de transacción por solicitud `/tx_info` y acepta valores de `1` a `999`. El host público rechaza cuerpos de solicitud de más de `5120` bytes. |
| Concurrencia de transacciones de `node-parity from-genesis` | — | `--koios-tx-info-concurrency` | — | `8` de forma predeterminada. Solo `node-parity from-genesis` admite esta opción. Controla el número de solicitudes `/tx_info` que Dingo mantiene simultáneamente y acepta valores de `1` a `64`. |
| Directorio de captura de límites de `node-parity from-genesis` | — | `--boundary-capture-dir` | — | El operador puede indicar un directorio de capturas de límites para la comparación de UTxO desde génesis. |

Cada valor respaldado por archivos debe cumplir estos requisitos:

- La ruta debe identificar un archivo regular. Dingo rechaza directorios, dispositivos y otros caminos no regulares.
- Dingo acepta como máximo `64 KiB` de contenido. Elimina los caracteres `CR` y `LF` finales y rechaza el contenido vacío o compuesto únicamente de espacios.
- El archivo y cada entrada ancestral de su ruta deben tener una propiedad confiable. En Unix, el usuario que ejecuta el proceso o root debe ser propietario del archivo y de cada entrada ancestral. Si el grupo u otros usuarios pueden escribir en un directorio ancestral, ese directorio debe tener el sticky bit (`chmod +t`). El bit setgid por sí solo, incluido el de la raíz de un volumen de Kubernetes con `fsGroup`, no impide que otros miembros del grupo renombren entradas. Como alternativa, el operador puede eliminar los permisos de escritura del grupo y de otros usuarios. Unix permite acceso al propietario y al grupo en el archivo, pero no a otros usuarios. Windows solo permite al propietario, Administrators y SYSTEM mediante la ACL correspondiente.
- Los errores identifican el valor o la ruta, pero nunca incluyen el contenido del archivo.

### Autenticación de manifiestos del registro de tokens

La sincronización del registro de tokens admite un archivo público sin manifiesto firmado y réplicas con manifiesto firmado.

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| URL del archivo del registro | `tokenRegistry.sourceUrl` | `--token-registry-source-url` | `DINGO_TOKEN_REGISTRY_SOURCE_URL` | Vacía de forma predeterminada. Dingo selecciona el archivo público correspondiente a la red. Un valor explícito debe ser una URL HTTPS absoluta. |
| URL del manifiesto firmado | `tokenRegistry.manifestUrl` | `--token-registry-manifest-url` | `DINGO_TOKEN_REGISTRY_MANIFEST_URL` | Vacía de forma predeterminada. Una réplica firmada requiere esta URL y `trustedManifestKey`; debe ser una URL HTTPS absoluta. |
| Clave de confianza del manifiesto | `tokenRegistry.trustedManifestKey` | `--token-registry-trusted-manifest-key` | `DINGO_TOKEN_REGISTRY_TRUSTED_MANIFEST_KEY` | Vacía de forma predeterminada. Una réplica firmada requiere esta clave junto con `manifestUrl`; configura una clave pública Ed25519 de 32 bytes codificada en hexadecimal. |
| Permitir retroceso del manifiesto | `tokenRegistry.allowRollback` | `--token-registry-allow-rollback` | `DINGO_TOKEN_REGISTRY_ALLOW_ROLLBACK` | `false` de forma predeterminada. Dingo aplica este ajuste solo cuando verifica la instantánea mediante un manifiesto firmado; utiliza `true` únicamente para un retroceso intencional del editor. |

Para sincronizar el archivo público, Dingo requiere que `tokenRegistry.manifestUrl` y `tokenRegistry.trustedManifestKey` permanezcan vacíos. Dingo utiliza `tokenRegistry.sourceUrl` o el archivo público predeterminado de la red sin exigir un manifiesto firmado. Para una réplica firmada, Dingo requiere ambos campos y rechaza una configuración que establezca solo uno.

En el flujo con manifiesto firmado, Dingo verifica el manifiesto frente a la URL del archivo configurada, el tamaño comprimido exacto y el resumen BLAKE2b-256. El manifiesto aporta la secuencia para las comprobaciones de retroceso. Dingo rechaza una instantánea cuando falta la autenticación, cuando sus datos no coinciden o cuando está incompleta; también rechaza una secuencia inferior salvo que `allowRollback` sea `true`, y rechaza un cambio de resumen con la misma secuencia. Una instantánea rechazada no sustituye la última aceptada.

### Credenciales de encabezados del registro de tokens

Utiliza `tokenRegistry.headerSecrets` para las credenciales de una réplica autenticada del registro de tokens. En YAML, es un mapa de nombres de encabezado a valores secretos:

```yaml
tokenRegistry:
  headerSecrets:
    Authorization: "Bearer <token>"
```

La variable de entorno es `DINGO_TOKEN_REGISTRY_HEADER_SECRETS` y utiliza pares `name:value` separados por comas. Cada par se divide en el primer signo de dos puntos; el valor puede incluir más signos de dos puntos, pero no comas. No existe opción CLI porque expondría las credenciales en la lista de procesos.

Dingo oculta los valores de los encabezados en la configuración presentada y en los errores. Las solicitudes con credenciales deben utilizar un origen HTTPS o de loopback. Rechaza los nombres y valores de encabezado mal formados y los nombres reservados para el transporte o la solicitud. Si una redirección cambia el esquema o el host, elimina las credenciales antes de seguirla.

### Producción de bloques

Dingo v0.94.0 no admite `ForgePrimaryChainTipToleranceSlots` ni `forgePrimaryChainTipToleranceSlots` en YAML, CLI o variables de entorno. Elimina esos ajustes sin sustituirlos por otro campo.

Configura opcionalmente `forgeAppliedTipStalenessSlots` en YAML, `--forge-applied-tip-staleness-slots` en CLI o `DINGO_FORGE_APPLIED_TIP_STALENESS_SLOTS` en el entorno. El valor predeterminado `0` desactiva el límite. Dingo solo lo evalúa cuando existe un objetivo de origen corroborado y lo ignora si el objetivo es desconocido.

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Límite de referencias de transacciones del bloque endorser | `forgeEbMaxTxRefs` | `--forge-eb-max-tx-refs` | `DINGO_FORGE_EB_MAX_TX_REFS` | `0` en Dingo v0.102.0. `0` desactiva únicamente el límite de referencias impuesto por el operador. Los límites del protocolo y del tamaño codificado del bloque endorser siguen limitando la selección. Un valor positivo configurado puede imponer un límite inferior. |

### Pools de productores de bloques en YAML

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y comportamiento |
| --- | --- | --- | --- | --- |
| Pools de productores de bloques | `blockProducerPools` | — | — | Solo YAML. Si falta la lista o está vacía, Dingo mantiene la configuración de un solo pool en las claves de nivel superior. Una lista con elementos reemplaza las claves de nivel superior `shelley*` y los ajustes de origen KES relacionados; cada entrada define su propio pool. |

Cada entrada de `blockProducerPools` requiere `shelleyVrfKey`, `shelleyOperationalCertificate` y exactamente un origen KES: `shelleyKesKey`, `shelleyKesAgentSocket` o `shelleyKesAgentAddress`/`shelleyKesAgentAddresses`. `shelleyKesAgentSignTimeout` y `shelleyKeyWatchInterval` de nivel superior se aplican a todos los pools. Las entradas anidadas no tienen opciones CLI ni variables de entorno independientes.

Dingo rechaza una lista con ajustes de pool único heredados de nivel superior, rutas duplicadas de certificados operativos y configuraciones remotas compartidas sin perfiles distintos. Varios pools pueden usar el mismo listener remoto cuando cada uno define un valor diferente para `shelleyKesAgentProfile`; Dingo rechaza un perfil ausente o repetido para ese listener.

#### Socket del agente KES de Shelley

La opción `--shelley-kes-agent-socket` admite rutas de sockets del sistema de archivos y direcciones abstractas de Linux. Dingo resuelve las rutas relativas una vez al construir el cliente y reutiliza la ruta resuelta al reconectar. Conserva las direcciones abstractas con prefijo `@`, rechaza las direcciones literales con prefijo NUL al construir el cliente y aplica los límites de longitud de sockets de la plataforma.

#### Ajustes del agente KES remoto

| Configuración | Clave YAML | Opción CLI | Variable de entorno | Valor predeterminado y validación |
| --- | --- | --- | --- | --- |
| Dirección del agente KES remoto | `shelleyKesAgentAddress` o `blockProducerPools[].shelleyKesAgentAddress` | `--shelley-kes-agent-address` | `SHELLEY_KES_AGENT_ADDRESS` | Sin configurar. Introduce una dirección `host:port` para firmar mediante un agente remoto. En cada entrada de `blockProducerPools`, esta clave es una de las fuentes KES mutuamente excluyentes. |
| Direcciones del agente KES remoto | `shelleyKesAgentAddresses` o `blockProducerPools[].shelleyKesAgentAddresses` | `--shelley-kes-agent-addresses` | `SHELLEY_KES_AGENT_ADDRESSES` | Sin configurar. Introduce una lista ordenada de direcciones `host:port`; Dingo valida cada entrada y utiliza la lista para el cambio ordenado entre agentes. No combines este campo con `shelleyKesAgentAddress` en el mismo nivel. |
| Perfil del agente KES remoto | `shelleyKesAgentProfile` o `blockProducerPools[].shelleyKesAgentProfile` | `--shelley-kes-agent-profile` | `SHELLEY_KES_AGENT_PROFILE` | Sin configurar. El perfil selecciona la sesión de firma del agente remoto. Un perfil requiere `shelleyKesAgentAddress` o `shelleyKesAgentAddresses` del mismo nivel; los pools que comparten un listener remoto deben usar perfiles distintos. |
| Pin de la clave del servidor del agente KES remoto | `shelleyKesAgentServerSpkiSha256` o `blockProducerPools[].shelleyKesAgentServerSpkiSha256` | `--shelley-kes-agent-server-spki-sha256` | `SHELLEY_KES_AGENT_SERVER_SPKI_SHA256` | Sin configurar. Introduce el SHA-256 en hexadecimal del SubjectPublicKeyInfo del certificado TLS del agente, que el agente registra al arrancar como `server_spki_sha256`. Dingo elimina los espacios en blanco iniciales y finales y exige exactamente 64 caracteres hexadecimales. Si se configura, Dingo exige que el pin coincida; si también se configura `shelleyKesAgentCaFile`, ambas comprobaciones deben tener éxito. Sin pin ni CA configurada, Dingo verifica el certificado del agente con x509 estándar frente a las raíces del sistema para el nombre de host de la dirección; en Unix, `SSL_CERT_FILE` y `SSL_CERT_DIR` seleccionan una CA privada. No se puede combinar con `shelleyKesAgentPlaintext`. |
| Archivo de CA del agente KES remoto | `shelleyKesAgentCaFile` o `blockProducerPools[].shelleyKesAgentCaFile` | `--shelley-kes-agent-ca-file` | `SHELLEY_KES_AGENT_CA_FILE` | Sin configurar. Ruta a un paquete PEM de CA privada para verificar el certificado TLS del agente en lugar de las raíces del sistema. Si también se configura `shelleyKesAgentServerSpkiSha256`, Dingo exige que la CA y el pin verifiquen el certificado. Dingo vuelve a cargar el paquete para las nuevas sesiones; no se puede combinar con `shelleyKesAgentPlaintext`. |
| Certificado de cliente del agente KES remoto | `shelleyKesAgentClientCertFile` o `blockProducerPools[].shelleyKesAgentClientCertFile` | `--shelley-kes-agent-client-cert-file` | `SHELLEY_KES_AGENT_CLIENT_CERT_FILE` | Sin configurar. Ruta al certificado de cliente TLS en formato PEM de este nodo para el agente remoto. Es opcional; configúralo junto con `shelleyKesAgentClientKeyFile` o deja ambos sin configurar. Con ambos configurados, Dingo presenta el certificado cuando el agente lo solicita, y el enlace usa TLS mutuo solo en ese caso; el agente decide si lo solicita, y Bursa lo solicita solo cuando `kes_agent.attested_client_ca_file` está configurado. Sin ellos, Dingo no envía certificado de cliente. No se puede combinar con `shelleyKesAgentPlaintext`. |
| Clave de cliente del agente KES remoto | `shelleyKesAgentClientKeyFile` o `blockProducerPools[].shelleyKesAgentClientKeyFile` | `--shelley-kes-agent-client-key-file` | `SHELLEY_KES_AGENT_CLIENT_KEY_FILE` | Sin configurar. Ruta a la clave de cliente TLS en formato PEM de este nodo para el agente remoto. Dingo rechaza una clave de cliente sin certificado de cliente, y un certificado sin clave. |
| TCP sin cifrar para el agente KES remoto | `shelleyKesAgentPlaintext` o `blockProducerPools[].shelleyKesAgentPlaintext` | `--shelley-kes-agent-plaintext` | `SHELLEY_KES_AGENT_PLAINTEXT` | `false`. Usa `true` para que el enlace con el agente remoto use TCP sin cifrar en lugar de TLS, en despliegues donde otro componente protege el enlace, como un sidecar de service mesh. El ajuste equivalente del agente es `kes_agent.attested_plaintext`. Un pin de la clave del servidor, una CA y un certificado de cliente necesitan TLS, por lo que Dingo rechaza este ajuste junto con `shelleyKesAgentServerSpkiSha256`, `shelleyKesAgentCaFile`, `shelleyKesAgentClientCertFile` o `shelleyKesAgentClientKeyFile`. |
| Tiempo de espera de firma del agente KES | `shelleyKesAgentSignTimeout` | `--shelley-kes-agent-sign-timeout` | `SHELLEY_KES_AGENT_SIGN_TIMEOUT` | `0`, que usa el valor predeterminado del cliente de `500ms`. Limita un intercambio de firma en modo sign con el agente KES. Introduce una duración positiva menor que `1s`; Dingo rechaza un valor negativo o un valor de `1s` o superior durante la validación de la configuración. La producción de bloques llama al firmante de forma síncrona en el bucle alineado con los slots, por lo que el tiempo de espera debe ser menor que un slot. Solo de nivel superior; se aplica a todos los pools. |

Las opciones CLI y las variables de entorno de estos campos configuran únicamente los ajustes de nivel superior; las entradas de `blockProducerPools` utilizan sus claves YAML correspondientes.

El enlace con un agente remoto usa TLS 1.3 de forma predeterminada. Dingo autentica el agente mediante el pin de la clave del servidor cuando está configurado; si no hay pin, utiliza `shelleyKesAgentCaFile` cuando está configurado y, en caso contrario, la verificación x509 estándar frente a las raíces del sistema. Dingo vuelve a cargar la CA, el certificado de cliente y la clave de cliente para las nuevas sesiones sin reiniciar el nodo. Cada ajuste de esta tabla, salvo las direcciones, se aplica a todas las direcciones de `shelleyKesAgentAddresses`. El pin, la CA, el certificado de cliente, la clave de cliente, el ajuste de TCP sin cifrar y el perfil requieren `shelleyKesAgentAddress` o `shelleyKesAgentAddresses`; Dingo rechaza cualquiera de ellos sin una dirección. `shelleyKesAgentSignTimeout` solo existe en el nivel superior y no se configura en las entradas de `blockProducerPools`.

### Proveedor Kupo

El proveedor Kupo opcional se configura bajo `plugins.api.kupo`. Utiliza `provider: "builtin"` para seleccionar el integrado. Kupo requiere `storageMode: api`; `--kupo-provider` selecciona el proveedor desde CLI. Un valor `0` en `plugins.api.kupo.config.port` desactiva el servicio.

El ejemplo también contiene patrones de despliegue comentados para nodos relay, API/datos, productores, archivos, caducidad del historial y desarrollo. Revisa sus advertencias antes de activar ajustes que alteren el consenso, el forjado o la exposición a la red.


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
