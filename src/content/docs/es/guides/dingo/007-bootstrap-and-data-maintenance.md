---
title: Arranque y mantenimiento de datos
description: Arranca Dingo con Mithril y mantén su base de datos local de forma segura.
---

## Arrancar desde Mithril

Dingo incluye un cliente Mithril que descarga e importa una instantánea de la red antes de sincronizar los bloques restantes. El flujo habitual es:

```sh
dingo mithril list
dingo mithril show <snapshot-hash>
dingo mithril sync --config ./dingo.yaml
dingo serve --config ./dingo.yaml
```

Usa los comandos de instantáneas admitidos por la versión de Dingo instalada; ejecuta `dingo mithril --help` para consultar las opciones exactas. La verificación de instantáneas de Mithril comprueba la cadena de certificados y los datos firmados. Tras la importación, Dingo valida los bloques a partir del punto importado. El modo de almacenamiento API también completa los datos históricos de consulta después de cargar la instantánea; el modo core conserva el estado de consenso y los datos de bloques sin el índice histórico completo de las API.

Para los pools elegibles que producen bloques, el modo API conserva las filas de recompensa de líder con importe cero solo en rondas que el sistema calcula después de la corrección. Las rondas anteriores requieren recalcular o resincronizar los datos para completar esas filas; por ejemplo, reconstruye `IndexerDB` desde génesis.

Con `mithril.cleanupAfterLoad` habilitado, Dingo retira de forma incremental los fragmentos inmutables que ha extraído después de comprometer de forma duradera sus bloques en el almacén de blobs. Dingo configura la opción en `true` de forma predeterminada, elimina los archivos `.chunk`, `.primary` y `.secondary` de cada fragmento anterior, conserva como ancla de reanudación el fragmento más reciente cuyos bloques ya comprometió y reduce el almacenamiento duplicado de los fragmentos extraídos y los blobs durante la carga. Configura esta opción en YAML con `mithril.cleanupAfterLoad`, mediante `--mithril-cleanup-after-load` o con `DINGO_MITHRIL_CLEANUP`.

Si una carga se interrumpe, Dingo registra internamente `mithril_immutable_retired_below` y reanuda en el primer fragmento conservado, sin volver a descargar los fragmentos ya retirados. Dingo utiliza este marcador solo para reanudar, lo elimina al completar la importación y no requiere que el operador lo configure ni lo edite.

En un arranque nuevo con `dingo mithril sync`, Dingo importa el estado auxiliar cuando se trata de un estado limpio de Babbage sin actualización pendiente de parámetros del protocolo, sin recompensas instantáneas pendientes ni efectos pendientes de delegación de génesis, y Dingo puede leer su contenido pre-Conway. Cuando existe configuración del nodo, las delegaciones de génesis registradas también deben coincidir con el génesis de Shelley configurado; Dingo también puede importar estados de Conway y posteriores. Solo si el estado no cumple estas condiciones y la importación devuelve `ErrPreConwaySnapshotUnsupported` antes de escribir datos, Dingo reproduce desde génesis los archivos inmutables verificados de la instantánea. Después, valida que la punta de la base de datos coincida con la punta certificada de ImmutableDB tanto en slot como en hash. Si la reproducción falla o las puntas no coinciden, Dingo deja la sincronización lista para reanudarla en otro intento. Tras una reproducción correcta, Dingo limpia el progreso de importación, no registra un límite de estado importado y registra el marcador de importación inmutable. Esta ruta solo aplica a arranques nuevos; no se aplica a la puesta al día ni a la reparación de recompensas.

Consulta el [inicio rápido](/es/guides/dingo/002-quick-start-overview/) para seguir todo el proceso de la primera ejecución. El tamaño de las instantáneas, el uso de disco y el tiempo de carga varían entre redes y aumentan a medida que avanza la cadena; deja espacio tanto para los archivos descargados como para la base de datos durante la importación.

### Crear y servir artefactos de Mithril

Crea un artefacto de Mithril a partir de la base de datos de un nodo Cardano y sirve los artefactos almacenados mediante el servidor Mithril configurado:

```sh
dingo mithril snapshot create --db-dir <cardano-node db>
dingo mithril serve --config ./dingo.yaml
```

Para los estados del ledger de Shelley a Babbage, `dingo mithril snapshot create` extrae la época del estado y la utiliza para crear la instantánea cuando el análisis completo no admite esa era. El analizador rechaza una época CBOR nula o indefinida; no la interpreta como la época `0`. Dingo sigue rechazando los estados de Byron y los estados que no puede leer.

Configura `mithril.server.artifactStore` antes de crear o servir artefactos. Establece `mithril.server.publicBaseUrl` en un origen absoluto válido con el esquema `http://` o `https://`, sin credenciales, ruta, consulta ni fragmento. Configura el puerto del servicio en `mithril.server.port`. El servidor permite leer los artefactos públicamente, y los clientes pueden descargarlos mediante solicitudes de rangos HTTP.

Usa `mithril.server.redirectBaseUrl` para redirigir las solicitudes de archivos a un almacén público de objetos. Si necesitas HTTPS para el servidor de artefactos, activa `mithril.server.tlsEnabled` con el certificado compartido de Dingo. Usa `mithril.server.keepSnapshots` para conservar un número determinado de las instantáneas más recientes. Activa los ajustes opcionales de `mithril.server.aggregator` cuando Dingo deba recopilar firmas y certificar instantáneas. Consulta la [referencia de configuración de `mithril`](https://raw.githubusercontent.com/blinklabs-io/dingo/v0.104.1/dingo.yaml.example) para ver todos los ajustes de `server` y `aggregator`.

El arranque con Mithril v2 solo acepta ubicaciones de artefactos y redirecciones del origen del agregador configurado o del origen oficial de Mithril `storage.googleapis.com`. Dingo mantiene la exigencia de `https://` y la excepción de desarrollo local para destinos de loopback. Cada arranque aplica un presupuesto global que suma las solicitudes y los bytes de artefactos y redirecciones, exige completar la descarga en 24 horas, limita los archivos inmutables a 100000 y elimina ubicaciones duplicadas hasta dejar un máximo de cuatro por componente de artefacto. La extracción también limita el número de entradas y los bytes descomprimidos, y reserva el espacio libre necesario. Dingo utiliza límites integrados para estas protecciones.

Antes de la extracción, Dingo verifica el manifiesto auxiliar firmado, sus rutas permitidas y sus resúmenes criptográficos. Los archivos inmutables no proporcionan árboles del ledger sin autenticar; Dingo solo restaura el estado del ledger desde el archivo auxiliar firmado.

En la era Dijkstra, la importación de Mithril reconstruye los parámetros de los pools vigentes al comienzo de la época y coloca los retiros asociados en el límite inmediatamente anterior a esa época. Como resultado, Dingo acredita los reembolsos de depósitos de `POOLREAP` en la cuenta de recompensas vigente durante la época que terminó, aunque el pool registre otra cuenta durante esa época. Para las marcas congeladas por `SNAP`, Dingo calcula los votos automáticos con la cuenta de recompensas vigente antes de la actualización de pools.

## Cargar una ImmutableDB local o remota

`dingo load` acepta un directorio ImmutableDB local o una raíz ImmutableDB remota. Configura `immutableDbPath` o `DINGO_IMMUTABLE_DB_PATH`, o pasa el origen como argumento posicional de `dingo load`. Para datos locales, usa una ruta de directorio local. Para un origen remoto, usa una URL `https://`; Dingo solo acepta `http://` para destinos de loopback y rechaza los demás orígenes HTTP. Dingo rechaza los destinos HTTPS privados o de uso especial en la URL inicial, tras cada redirección y en cada respuesta DNS obtenida al conectarse. No utiliza los ajustes de proxy HTTP del entorno para el tráfico de importación remota.

Dingo aplica límites agregados de bytes transferidos, caché activa, datos temporales, espacio libre reservado y concurrencia para toda la importación, según el rango solicitado. Si la importación supera un límite o la reserva de espacio libre, Dingo falla explícitamente en vez de permitir un uso ilimitado de recursos. Cuando falla una importación, limpia los archivos temporales, incluso si el fallo ocurre durante la configuración o la inicialización del presupuesto.

Dingo retrocede los bloques inmutables copiados que la reproducción de confianza o el procesamiento hayan dejado sin aplicar hasta la punta aplicada del ledger. Si el backend de almacenamiento rechaza ese retroceso, la carga informa tanto del fallo original como del fallo al retroceder. Recupera la base de datos antes de intentar otra carga; Dingo no recupera automáticamente todos los fallos de carga.

La raíz remota debe proporcionar `tip.json` y tríadas completas de archivos numerados. Los tres archivos de cada tríada deben utilizar el mismo número de cinco dígitos:

```text
tip.json
NNNNN.chunk
NNNNN.primary
NNNNN.secondary
```

Dingo descarga por adelantado en las cachés temporal y de archivos listos bajo `<databasePath>/immutable-download/`. Guarda las descargas interrumpidas como archivos `.part`, las reanuda con solicitudes HTTP Range y reintenta las solicitudes fallidas. Traslada las tríadas completas a la caché de archivos listos por orden de número de fragmento y reproduce el rango contiguo. Se detiene después del fragmento que contiene el slot de `tip.json`, o antes si alcanza el primer fragmento sin publicar.

Dingo comprueba que el slot y el hash del bloque de la punta cargada coincidan con `tip.json`; si no coinciden, la carga falla. También falla si un `.chunk` publicado carece de su `.primary` o `.secondary` correspondiente. Publica en la raíz remota todos los fragmentos del rango contiguo para que la carga pueda avanzar hasta la punta.

### Validación de la importación del estado del ledger

La importación ordinaria del estado del ledger admite instantáneas limpias de Babbage cuando no contienen una actualización pendiente de parámetros del protocolo ni recompensas instantáneas pendientes ni efectos pendientes de delegación de génesis, y Dingo puede leer su contenido pre-Conway. Si existe configuración del nodo, las delegaciones de génesis registradas deben coincidir con el génesis de Shelley configurado. Dingo también admite instantáneas de Conway y eras posteriores. Para las instantáneas pre-Conway que no cumplen estas condiciones, Dingo devuelve `ErrPreConwaySnapshotUnsupported` durante el análisis y las rechaza antes de persistir cualquier estado parcial del ledger o UTxO. Para el resto de la validación, Dingo comprueba la anchura del hash de la punta y de los nonces, los certificados e instantáneas de stake, la distribución de pools y el estado de gobernanza, los parámetros del protocolo y las relaciones entre las reservas de comisiones.

Durante un arranque de Mithril, Dingo también reconoce el estado auxiliar heredado como un único archivo `ledger/<slot>`. No acepta entradas heredadas que sean enlaces simbólicos ni directorios que solo contengan un archivo de suma de comprobación.

## Crear instantáneas, restaurar y truncar

Los comandos `dingo database` crean instantáneas, restauran o retroceden la base de datos configurada. Son operaciones de mantenimiento sin conexión: detén primero el nodo y comprueba que ningún otro proceso Dingo tenga abierto el directorio de datos.

```sh
dingo database snapshot --dir /backups/dingo-preview
dingo database restore /backups/dingo-preview
dingo database truncate --slot 12345678
```

`snapshot` requiere un directorio de destino que todavía no exista. Antes de restaurar, aparta el directorio de datos configurado existente; la ruta debe estar ausente o vacía. La restauración falla si el directorio contiene datos.

Dingo mantiene privadas las instantáneas locales. En Unix, Dingo crea la raíz de instantáneas, cada directorio hoja y el directorio de preparación con permisos `0700`, y crea los archivos de instantánea con permisos `0600`. En Windows, Dingo aplica ACL protegidas para permitir únicamente el acceso del propietario. Si el operador configura `databaseLifecycle.snapshotDir`, Dingo valida que el directorio pertenezca al propietario confiable del proceso y que la escritura resulte confiable antes de almacenar datos. Dingo rechaza el directorio si alguna comprobación falla.

Para las operaciones que autentican instantáneas, `databaseLifecycle.snapshotTrustKeyFile` debe identificar un archivo regular de no más de 1024 bytes, cuyo componente final no sea un enlace simbólico. En Unix, el usuario del nodo debe ser su propietario y el archivo solo debe conceder acceso a ese propietario. En Windows, el propietario debe ser el usuario del nodo o `BUILTIN\Administrators`; en este último caso, el proceso debe pertenecer al grupo de administradores, y la DACL debe restringir el acceso a las identidades permitidas. La autenticación rechaza los archivos que no cumplan cualquiera de estos requisitos.

Cuando una restauración local no utiliza una clave de confianza, Dingo solo acepta una instantánea procedente de una ubicación privada y de confianza. En Unix, Dingo comprueba la propiedad y los permisos de escritura del directorio de la instantánea, de los archivos requeridos y de todos los antecesores existentes de la ruta, incluidos los componentes que sean enlaces simbólicos. Activa el `sticky bit` en cualquier antecesor al que puedan escribir el grupo u otros usuarios. Una raíz de volumen `fsGroup` con solo `setgid` no basta, porque no impide que otro miembro del grupo cambie el nombre de las entradas. Activa el `sticky bit` con `chmod +t` o elimina el acceso de escritura del grupo y de otros usuarios. En Windows, una restauración local sin clave requiere un manifiesto autenticado. Si la ubicación no cumple estas condiciones de privacidad, configura correctamente una clave de confianza o utiliza una instantánea con un manifiesto autenticado.

El espejado en la nube requiere un manifiesto autenticado. Dingo no autentica automáticamente las instantáneas heredadas sin firma y no las espeja en la nube.

Las operaciones de instantánea y restauración de MySQL rechazan `tls=skip-verify`. Consulta la referencia de configuración de Dingo para conocer los valores TLS predeterminados de los proveedores.

`truncate` acepta exactamente un destino: `--slot`, `--hash` o `--block-number`. Elimina los bloques y metadatos posteriores a ese punto para que el nodo vuelva a sincronizar desde la nueva punta. Consulta todas las opciones con `dingo database --help` antes de ejecutar una recuperación. Dingo rechaza los destinos anteriores al límite de confianza de Mithril registrado, porque el historial UTxO necesario no está disponible localmente antes de ese punto. El truncado también puede fallar si la base de datos ya no conserva el historial de UTxO consumidos que requiere el destino. Si el historial local es insuficiente, utiliza una instantánea de la base de datos de un par completamente sincronizado que conserve el historial necesario.

## Caducidad del historial y archivos

La caducidad del historial elimina los archivos de bloques inmutables antiguos del almacenamiento local, pero conserva los índices del ledger y los metadatos. Las lecturas de esos bloques necesitan un [archivo Bark](/es/guides/dingo/006-apis-and-archive/) configurado; en caso contrario, devuelven un error de historial caducado. El servicio de archivo utiliza un proveedor de almacenamiento de objetos capaz de emitir URL de descarga firmadas. Configura la frecuencia de caducidad, el almacenamiento de archivo y las listas de hosts de descarga permitidos mediante el [ejemplo de configuración](https://raw.githubusercontent.com/blinklabs-io/dingo/v0.104.1/dingo.yaml.example) de Dingo v0.104.1. Usa ese ejemplo únicamente con Dingo v0.104.1; las opciones pueden cambiar entre versiones.

Configura el límite de descarga comprimida por objeto Mithril mediante `mithril.downloadMaxBytes` en `dingo.yaml`, `--mithril-download-max-bytes` en la línea de comandos o `DINGO_MITHRIL_DOWNLOAD_MAX_BYTES` en el entorno. El valor `0` utiliza los límites integrados: `512 GiB` para `v1`; en `v2`, `1 GiB` para archivos inmutables, `256 MiB` para la lista de resúmenes y `64 GiB` para datos auxiliares. Un valor positivo en bytes sustituye el límite integrado para cada objeto descargado. Un valor negativo no es válido y hace fallar la validación de la configuración.

---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
