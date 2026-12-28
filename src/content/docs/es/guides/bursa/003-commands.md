---
title: Guía de línea de comandos
description: Guía de línea de comandos de Bursa.
---

Ahora podemos usar la línea de comandos para crear una billetera de Cardano y generar todos los archivos que necesitaremos para administrar la billetera. También podemos iniciar la API y acceder a la documentación Swagger de la API.

Bursa también se puede usar para generar scripts multifirma, hashes y claves, incluidas las claves y certificados necesarios para ejecutar un stake pool de Cardano.

La [referencia de configuración de Bursa](../009-configuration-reference) documenta los campos YAML de `kes_agent` y la configuración de `bursa kes-agent`.

Actualmente hay 11 categorías de comandos que Bursa puede ejecutar, lo que la convierte en una herramienta poderosa para los usuarios de Cardano.

> **Categorías de comandos de Bursa**
> 1. [wallet](#wallet) &nbsp; - Comandos para generar billetera y los archivos necesarios para administrar una billetera de Cardano
> 2. [api](#api)  &emsp;&nbsp;&nbsp; - Comandos para ejecutar la API
> 3. [kes-agent](#kes-agent) - Comando para ejecutar el agente KES para un productor de bloques de Cardano
> 4. [cert](../004-cert-commands)   &emsp;&nbsp; - Comandos para generar varios certificados de Cardano
> 5. [hash](../005-hash-commands)  &nbsp;&nbsp;&nbsp; - Comandos para generar hashes criptográficos usados en Cardano
> 6. [script](../006-script-commands) &nbsp;&nbsp; - Comandos para operaciones multifirma
> 7. [address](../007-address-commands) - Comandos para trabajar con direcciones de Cardano
> 8. [key](../008-key-commands)  &emsp;&nbsp;&nbsp; - Comandos para derivar claves individuales a partir de una mnemónica
> 9. [tx](#tx) - Operaciones de transacciones
> 10. [sign](#sign) - Firma y verificación de mensajes CIP-8/CIP-30
> 11. [signer](#signer) - Servicio de firma remota

En los comandos `cert` y `address`, cada archivo de clave de verificación debe ser un sobre JSON o de texto cuyo tipo corresponda al rol que espera el comando. Bursa rechaza los sobres de otros roles y las claves sin sobre; `--kes-vkey` conserva la compatibilidad con las formas bech32 y hexadecimal, además de aceptar un sobre de clave KES.

***

<a name="wallet"></a>

## Usar la línea de comandos para crear una billetera y generar archivos de billetera

Podemos usar la línea de comandos para crear una billetera y generar todos los archivos que necesitaremos para administrar nuestra billetera de Cardano.

Para este ejemplo creamos los archivos de billetera en la carpeta `dev` usando la bandera `--output` y dándole un directorio donde generar los archivos.

```bash
./bursa wallet create --output dev
```

![bursa-wallet-create-with-output-string](/bursa-wallet-create-with-output-string.png)

Ahora tendremos todos los archivos de billetera en nuestro directorio `dev`.

![bursa-wallet-files](/bursa-wallet-files.png)

### Restaurar e inspeccionar una billetera

Restaura una mnemónica BIP-39 existente desde un archivo protegido e inspecciona los archivos de claves generados:

```sh
./bursa wallet restore --mnemonic-file dev/seed.txt --output restored-wallet
./bursa wallet load --dir restored-wallet
```

`--output` escribe direcciones y archivos de claves; si se omite, la restauración solo registra las direcciones. No copia la mnemónica al directorio de salida. Mantén la mnemónica y las claves de firma privadas y con copias de seguridad seguras. Las fuentes de mnemónica se consultan en este orden: `--mnemonic` (obsoleto), variable de entorno `MNEMONIC`, `--mnemonic-file` y archivo predeterminado `seed.txt`. Elimina `MNEMONIC` al usar `--mnemonic-file`. Los argumentos `--mnemonic` y `--password` están obsoletos porque otros usuarios locales pueden ver los argumentos del proceso; usa `--mnemonic-file` y `--password-file` en su lugar. Usa `--password-file /path/to/password.txt` si la billetera se derivó con una contraseña BIP-39; es una contraseña de derivación, no cifra los archivos de salida.

`wallet load` lee archivos de claves existentes sin derivar otra billetera. El valor hexadecimal de las claves privadas se oculta por defecto; `--show-secrets` lo muestra explícitamente. Consulta las opciones con `./bursa wallet restore --help` y `./bursa wallet load --help`.

***

<a name="api"></a>

## Usar la línea de comandos para iniciar API

Si queremos usar la API, podemos usar la línea de comandos para iniciarla ejecutando el siguiente comando.

```bash
./bursa api
```

![bursa-start-api](/bursa-start-api.png)

## Acceder a la documentación Swagger de la API

Puedes verificar la API de Bursa yendo a tu IP:puerto/swagger/index.html. Por favor ajusta la IP y tu puerto si es necesario.

```text
http://localhost:8080/swagger/index.html
```

![bursa-swagger](/bursa-swagger.png)

Cuando la API heredada escucha en una dirección que no sea de loopback, configure TLS 1.3 o posterior y exactamente una fuente de confianza bearer. Consulte la [referencia de configuración](../009-configuration-reference).

***

<a name="kes-agent"></a>

## Usar la línea de comandos para ejecutar el agente KES

El subcomando `kes-agent` ejecuta el agente KES para un productor de bloques de Cardano. Configure `kes_agent.mode` con `serve-key` para proporcionar la clave de firma KES al productor o con `sign` para firmar encabezados de bloque en su nombre.

```bash
./bursa kes-agent --config /path/to/kes-agent.yaml
```

La opción `--config` especifica la ruta al archivo de configuración YAML. Como alternativa, use la variable de entorno `BURSA_CONFIG` para indicar la ruta.

Compruebe la preparación del agente con el siguiente comando:

```bash
./bursa kes-agent ready --config /path/to/kes-agent.yaml
```

El comando termina correctamente solo cuando el agente está preparado. El comando sirve como una prueba de preparación `exec`.

### Formatos de encabezado en modo `sign`

En modo `sign`, `message` acepta un cuerpo de encabezado Praos (Babbage/Conway) con exactamente 10 campos o un cuerpo nativo Dijkstra con exactamente 12 campos. El cuerpo debe usar CBOR sin etiquetas y no puede incluir bytes finales; Bursa rechaza cuerpos sobredimensionados o malformados y cualquier cantidad de campos que no sea 10 ni 12. En un cuerpo Dijkstra, CBOR debe representar el tamaño de `leios_announcement` como un entero sin signo.

Bursa aplica estas comprobaciones antes de enrutar el perfil, ejecutar las comprobaciones de autorización y protección o firmar el mensaje. El enrutamiento del perfil y la firma usan el mismo analizador estricto, por lo que un cuerpo malformado no puede enrutarse a un perfil. Una solicitud rechazada no cambia el límite inferior del período ni el registro de la última ranura firmada. Cuando la solicitud es válida, la firma cubre los bytes originales de `message`. Consulte la [referencia de configuración](../009-configuration-reference) y el [protocolo de KES-agent](https://github.com/blinklabs-io/bursa/blob/main/docs/signer/kes-agent-protocol.md) para obtener más información.

Consulte la [referencia de configuración](../009-configuration-reference) para `kes_agent.mode`, `kes_agent.service_socket`, `kes_agent.control_socket`, `kes_agent.service_socket_mode`, `kes_agent.control_socket_mode`, `kes_agent.cold_vkey_file`, `kes_agent.cold_vkey_hex`, `kes_agent.staged_key_attestation_key_file`, `kes_agent.system_start`, `kes_agent.slot_length`, `kes_agent.slots_per_kes_period`, `kes_agent.max_kes_evolutions`, `kes_agent.evolve_interval` y `kes_agent.guard_file`.

### Controlar un agente KES en ejecución

`bursa kes-agent control` envía un comando a un agente KES en ejecución mediante su socket de control local. `--socket` tiene prioridad sobre todas las demás fuentes y establece directamente la ruta del socket. Sin `--socket`, el comando consulta `kes_agent.control_socket` en el archivo YAML seleccionado por `--config` o `BURSA_CONFIG`.

Las opciones de control son:

- `--config`: selecciona el archivo YAML del agente.
- `--socket`: ruta explícita del socket de control; sustituye la ruta obtenida de la configuración.
- `--profile`: selecciona el perfil sobre el que actúa el comando cuando el agente tiene varios perfiles. El comando permite omitir esta opción con un solo perfil. `info` sin `--profile` muestra todos los perfiles.

Los subcomandos disponibles son:

- `info`: muestra el estado de las claves del agente.
- `gen-staged-key`: genera una clave KES en estado staged y muestra su clave de verificación. `--out` es opcional; con esta opción, el comando imprime primero la respuesta y después escribe la clave como sobre de `cardano-cli`. El comando no sobrescribe un archivo existente. Con `--attestation-out <path>`, el comando guarda en un archivo JSON la atestación firmada de la clave staged que devuelve el agente. El firmante puede usar el archivo como `attestation` en la solicitud de certificado operativo. El agente devuelve la atestación solo cuando ejecuta un listener TLS atestado en modo `sign`. Sin `kes_agent.staged_key_attestation_key_file`, cada atestación usa la clave TLS activa del listener atestado; después de una rotación TLS, las atestaciones siguientes usan la nueva clave sin reiniciar el agente. Con `kes_agent.staged_key_attestation_key_file`, Bursa usa una identidad ML-DSA-65 dedicada que no cambia con la rotación TLS. Si no devuelve una atestación, la solicitud de `--attestation-out` produce un error y no crea un archivo vacío.
- `install-key`: instala la clave staged mediante un certificado operativo. Requiere `--opcert` y lee un sobre de `cardano-cli` de tipo `NodeOperationalCertificate`.
- `drop-key`: elimina material de clave. Requiere `--target`, cuyo valor debe ser `staged`, `active` o `all`. El comando elimina los registros correspondientes del almacén compartido y borra la clave local, por lo que las réplicas dejan de servirla después de sincronizarse y un reinicio no la vuelve a cargar. También elimina las entregas `KeyPush` pendientes. Si falla la eliminación del almacén, el agente borra la clave local, devuelve un error y permite repetir el comando cuando el almacén vuelva a estar disponible.

El listener atestado admite control remoto solo mediante TLS con certificados de cliente verificados por `attested_client_ca_file`. Para el control, autorice certificados mediante `control_client_spki_sha256` o `control_client_common_names`; para la firma, use `sign_client_spki_sha256` o `sign_client_common_names`. Las listas CommonName también están disponibles mediante `KESAGENT_CONTROL_CLIENT_COMMON_NAMES` y `KESAGENT_SIGN_CLIENT_COMMON_NAMES`. Bursa recorta los espacios de cada entrada, rechaza entradas vacías y compara los nombres exactamente con el CommonName de un certificado de cliente verificado. El sujeto del certificado debe contener exactamente un CommonName no vacío y ningún otro atributo. Las listas SPKI y CommonName pueden coexistir, y cualquiera de ellas puede autorizar el rol correspondiente. La autorización de control no concede autorización para firmar. Una sesión remota de control solo admite `info`, `gen-staged-key` e `install-key`; `drop-key` solo funciona mediante el socket de control local. Consulte la [referencia de configuración](../009-configuration-reference) para colocar estas listas en el nivel superior o dentro de cada perfil.

Cada subcomando imprime la respuesta del agente como JSON y codifica en hexadecimal los campos de bytes. Cuando la respuesta incluye una atestación, la salida también incluye `attestation_spki_sha256`, que identifica la clave que firmó la atestación. Use este pin en `opcerts[].kes_agents[].spki_sha256` cuando configure `kes_agent.staged_key_attestation_key_file`; sin ese archivo, use el pin de la clave TLS activa que Bursa registra como `server_spki_sha256`. La respuesta omite `attestation_spki_sha256` cuando no incluye una atestación.

El comando termina con un estado distinto de cero cuando el agente rechaza una solicitud. Cada solicitud tiene un límite de 30 segundos; la cancelación detiene de inmediato la lectura o escritura bloqueada del socket.

Bursa comprueba los archivos `attested_tls_cert_file`, `attested_tls_key_file` y `attested_client_ca_file` durante cada handshake TLS. Aplica los cambios a los nuevos handshakes, mantiene las sesiones establecidas y conserva TLS 1.3. Publique cada certificado, clave y paquete CA completo; Bursa analiza estrictamente el paquete CA y no aplica una publicación parcial. Si una recarga falla, el agente conserva el último certificado, clave y paquete CA válidos.

La rotación de una clave KES sigue este orden: generar la clave staged, emitir sin conexión su certificado operativo con la clave fría del pool, instalar el certificado y comprobar el resultado con `info`. El agente no emite el certificado operativo.

```bash
./bursa kes-agent control --config /path/to/kes-agent.yaml gen-staged-key --out kes.vkey
# Emitir node.cert sin conexión para kes.vkey con la clave fría del pool
./bursa kes-agent control --config /path/to/kes-agent.yaml install-key --opcert node.cert
./bursa kes-agent control --config /path/to/kes-agent.yaml info
```

<a name="tx"></a>

## Operaciones de transacciones

Los comandos `tx decode`, `tx id`, `tx sign`, `tx witness` y `tx assemble` inspeccionan o firman una transacción existente sin conectarse a un nodo. `tx build` se conecta al nodo mediante su socket y usa los parámetros del protocolo que proporciona el nodo. Proporciona `unsigned.tx` como CBOR hexadecimal o como un sobre de texto JSON que contenga `cborHex`:

```sh
./bursa tx decode --tx-file unsigned.tx
./bursa tx id --tx-file unsigned.tx
./bursa tx sign --tx-file unsigned.tx --era Conway \
  --signing-key-file dev/payment.skey --out-file signed.tx
```

Los subcomandos `tx sign`, `tx witness` y `tx assemble` aceptan la opción opcional `--era`. Bursa acepta `Shelley`, `Allegra`, `Mary`, `Alonzo`, `Babbage`, `Conway` y `Dijkstra`, sin distinguir mayúsculas y minúsculas. Usa `--era` cuando el CBOR no declara una era y puede corresponder a más de una.

Bursa usa la era declarada por un sobre de texto cuando el archivo la incluye. Si el archivo también incluye `--era`, ambos valores deben coincidir. Bursa acepta el CBOR hexadecimal sin era o el sobre heredado `Tx` sin era sin `--era` solo cuando el CBOR corresponde a una sola era. Cuando corresponde a varias, Bursa solicita `--era` o un sobre cuyo tipo declare la era, como `Tx ConwayEra`; no infiere una era ambigua. Una era desconocida o un conflicto entre `--era` y el tipo del sobre produce un error.

Repite `--signing-key-file` para añadir varios firmantes. Para sesiones de firma separadas, crea testigos independientes y ensámblalos sobre la misma transacción:

```sh
./bursa tx witness --tx-file unsigned.tx --era Conway \
  --signing-key-file dev/payment.skey --out-file payment.witness
./bursa tx assemble --tx-file unsigned.tx --era Conway \
  --witness-file payment.witness --out-file assembled.tx
```

Los comandos de firma y ensamblado escriben estos sobres de texto JSON:

- Shelley: `TxSignedShelley`.
- Allegra, Mary, Alonzo, Babbage, Conway y Dijkstra: `Tx AllegraEra`, `Tx MaryEra`, `Tx AlonzoEra`, `Tx BabbageEra`, `Tx ConwayEra` y `Tx DijkstraEra`, respectivamente.
- Byron: `Tx`.

El comando de creación de testigos escribe estos sobres de texto JSON:

- Shelley, Allegra, Mary, Alonzo, Babbage, Conway y Dijkstra: `TxWitness ShelleyEra`, `TxWitness AllegraEra`, `TxWitness MaryEra`, `TxWitness AlonzoEra`, `TxWitness BabbageEra`, `TxWitness ConwayEra` y `TxWitness DijkstraEra`, respectivamente.
- Byron: `TxWitness`.

Bursa escribe los sobres en `--out-file`, o en la salida estándar si se omite. Repite `--witness-file` para incluir más testigos. `tx decode --protocol-params protocol-parameters.json` también estima la tarifa mínima a partir de un archivo JSON de parámetros del protocolo Cardano. Consulta las opciones con `./bursa tx --help` y el `--help` de cada subcomando.

Las rutas `/api/tx/sign` y `/api/tx/assemble` resuelven la era desde `tx_cbor`. Cuando el CBOR sin era o el sobre sin era corresponde a varias eras, el cliente debe enviar `tx_cbor` como un sobre de texto cuyo tipo declare la era, como `Tx ConwayEra`; de lo contrario, la solicitud devuelve HTTP `400` con instrucciones para corregir el formato.

### Construir una transacción

`tx build` usa `--socket-path`, `--network` y solicita al nodo los parámetros del protocolo para construir una transacción de operación del pool. `--max-fee` establece la tarifa máxima en lovelace y usa `2_000_000` lovelace de forma predeterminada. Bursa rechaza la construcción cuando los parámetros del nodo producen una tarifa mínima superior a ese límite. Para aceptar una tarifa mayor, indica explícitamente un valor superior:

```sh
./bursa tx build \
  --socket-path /run/cardano/node.socket \
  --network mainnet \
  --change-address "$CHANGE_ADDRESS" \
  --max-fee 3000000 \
  --out-file unsigned.tx
```

<a name="sign"></a>

## Firmar y verificar mensajes

`sign data` genera una firma COSE CIP-8/CIP-30 y una clave pública como JSON. Asigna a `ADDRESS_HEX` los bytes de la dirección de la clave de firma codificados en hexadecimal (en lugar del texto Bech32). Después de firmar, asigna a `SIGNATURE_HEX` y `COSE_KEY_HEX` los campos `signature` y `key` devueltos:

```sh
./bursa sign data --address "$ADDRESS_HEX" --payload 'Hello Cardano' \
  --signing-key-file dev/payment.skey
./bursa sign verify --signature "$SIGNATURE_HEX" --key "$COSE_KEY_HEX" \
  --payload 'Hello Cardano'
```

Usa `--payload-hex` en lugar de `--payload` para datos binarios. La verificación con el contenido esperado imprime `VALID` si tiene éxito y termina con un error si falla.

<a name="signer"></a>

## Iniciar el servicio de firma remota

El comando `signer` atiende solicitudes autenticadas de firma remota con los backends de custodia, permisos de clientes, políticas de claves y marcas de protección contra doble firma configurados:

```sh
./bursa signer --config /path/to/signer.yaml
```

Si se omite `--config`, `BURSA_CONFIG` selecciona el archivo YAML. Configura al menos un modo de autenticación: se admiten JWT bearer, certificados de cliente mTLS y firmas de solicitudes con claves autorizadas. Antes de iniciar el servicio, sigue la [guía operativa del firmante](https://github.com/blinklabs-io/bursa/blob/main/docs/signer/runbook.md) y adapta el [ejemplo de configuración](https://github.com/blinklabs-io/bursa/blob/main/docs/signer/signer.example.yaml) para la custodia, autenticación, TLS, permisos de clientes y marcas persistentes. La [descripción del firmante](https://github.com/blinklabs-io/bursa/blob/main/docs/signer/README.md) enlaza la especificación de la API y la guía de seguridad.

`bursa signer` no acepta argumentos posicionales. El comando rechaza cualquier subcomando desconocido o escrito incorrectamente antes de iniciar el servicio.

### Restablecer el contador de certificados operativos

Use `counter-reset` para restablecer el contador de un firmante:

```sh
./bursa signer counter-reset --config /path/to/signer.yaml \
  --key "$COLD_KEY_HASH" --chain-counter 10 --yes
```

Cuando la configuración incluye backends con perfil, use `--profile <perfil-configurado>` para seleccionar el perfil correspondiente, incluidos los backends `sops`. Para seleccionar un backend sin perfil en una configuración que también tiene backends con perfil, use `--unprofiled`. Ninguna de las dos opciones es necesaria cuando ningún backend tiene perfil. Consulte la [guía operativa del firmante](https://github.com/blinklabs-io/bursa/blob/main/docs/signer/runbook.md) para conocer el procedimiento completo.

### Custodia con Confidential Space

`bursa confidential-space-workload` acepta las opciones repetibles `--profile` y `--create-profile-counter` para servir la misma clave en perfiles independientes y crear explícitamente los contadores de perfiles que faltan. Cada perfil usa un objeto separado de Cloud Storage para sus contadores. Una carga de trabajo con una envoltura activa no vuelve a crear silenciosamente un contador de perfil eliminado.

```sh
./bursa confidential-space-workload \
  --audience "$WORKLOAD_AUDIENCE" \
  --kms-key "$KMS_KEY_RESOURCE" \
  --wrapped-key-file /var/lib/bursa/pool-key.wrapped \
  --counter-bucket "$COUNTER_BUCKET" \
  --counter-object pool-counter \
  --wif-credentials /etc/bursa/wif.json \
  --tls-cert-file /etc/bursa/workload.crt \
  --tls-key-file /etc/bursa/workload.key \
  --client-ca-file /etc/bursa/signer-ca.crt \
  --profile pool@mainnet --profile pool@preview \
  --require-hybrid-tls \
  --create-profile-counter pool@mainnet
```

Una VM de Confidential Space no tiene almacenamiento persistente. Para ejecutar la carga de trabajo sin estado local, guarda la clave de pool envuelta y todos los contadores de perfil en Secret Manager con `--state-secret`, y el certificado HTTPS de la carga de trabajo en otro secreto de Secret Manager con `--tls-secret`:

```sh
./bursa confidential-space-workload \
  --listen :8080 \
  --audience "$WORKLOAD_AUDIENCE" \
  --kms-key "$KMS_KEY_RESOURCE" \
  --state-secret "projects/$PROJECT/secrets/$STATE_SECRET" \
  --tls-secret "projects/$PROJECT/secrets/$TLS_SECRET" \
  --wif-credentials /etc/bursa/wif.json \
  --client-ca-file /etc/bursa/signer-ca.crt \
  --profile pool@mainnet --profile pool@preview \
  --require-hybrid-tls
```

`--state-secret` no se puede combinar con `--wrapped-key-file`, `--counter-bucket` ni `--counter-object`, y `--tls-secret` no se puede combinar con `--tls-cert-file` ni `--tls-key-file`. Cada contador de perfil es un registro dentro del secreto de estado en lugar de un objeto de Cloud Storage. Bursa no crea ninguno de los dos secretos y en este modo nunca genera una clave fría de pool: un inicio normal falla hasta que una importación escribe la clave en el secreto de estado. La CA de clientes y la configuración de Workload Identity Federation no son secretas; inclúyelas en una imagen derivada de la imagen de Bursa. `--require-hybrid-tls` está desactivado de forma predeterminada. Con esta opción, Bursa solo permite la negociación X25519MLKEM768 y rechaza el inicio si faltan los requisitos TLS o HTTPS, en lugar de continuar con una conexión que no cumpla la opción. Consulta [Persistencia de la custodia de Confidential Space](/es/guides/bursa/009-configuration-reference/#confidential-space-custody-persistence) para los permisos y el comportamiento ante fallos.

#### Importar una clave fría de pool existente

Inicia la carga de trabajo una vez en modo de importación sobre un secreto de estado vacío:

```sh
./bursa confidential-space-workload \
  --listen :8080 \
  --import \
  --import-authority-file /etc/bursa/import-authority.pub \
  --audience "$WORKLOAD_AUDIENCE" \
  --kms-key "$KMS_KEY_RESOURCE" \
  --state-secret "projects/$PROJECT/secrets/$STATE_SECRET" \
  --tls-secret "projects/$PROJECT/secrets/$TLS_SECRET" \
  --wif-credentials /etc/bursa/wif.json \
  --client-ca-file /etc/bursa/signer-ca.crt \
  --require-hybrid-tls
```

`--import` requiere `--state-secret` y `--import-authority-file`, y excluye `--profile` y `--create-profile-counter`, porque los perfiles llegan en la solicitud de importación. `--import-authority-file` contiene la clave pública de la autoridad de aprovisionamiento, que puede usar Ed25519 o ML-DSA-65 y debe ser distinta de la identidad TLS del cliente firmante. En modo de importación la carga de trabajo solo sirve las rutas de importación, nunca firma y termina tras una importación correcta.

Ejecuta el cliente de importación en la máquina que guarda la clave fría:

```sh
./bursa confidential-space import \
  --address https://workload.example.internal:8080 \
  --tls-ca-file ca.pem \
  --tls-client-cert-file client.pem \
  --tls-client-key-file client-key.pem \
  --audience "$WORKLOAD_AUDIENCE" \
  --image-digest sha256:IMAGE_DIGEST \
  --kms-key "$KMS_KEY_RESOURCE" \
  --signing-key-file pool-cold.skey \
  --vkey-file pool-cold.vkey \
  --authority-key-file import-authority.key \
  --require-hybrid-tls \
  --profile pool@mainnet=8 --profile pool@preview=0
```

El cliente verifica el token de atestación de la carga de trabajo, incluidos la audiencia y el digest de la imagen, antes de sellar la clave para la carga de trabajo y enviarla. `--signing-key-file` debe ser el archivo `StakePoolSigningKey_ed25519` no extendido y debe derivar la clave de `--vkey-file`. `--authority-key-file` contiene la clave de autoridad de aprovisionamiento Ed25519 o ML-DSA-65. Cada `--profile` es `NAME=NEXT`, donde `NEXT` es el siguiente número de emisión de certificado operativo que ese perfil puede firmar: uno más que el número de emisión más alto firmado con ese perfil, esté o no en la cadena, y nunca menor que el contador en cadena del pool en la red de ese perfil más uno. Usa `0` para un perfil que nunca ha emitido. Deja primero de emitir certificados con el firmante anterior; la carga de trabajo no puede corregir `NEXT` después de la importación.

Para compartir una sola clave entre todos los perfiles, usa una ruta normal para `--signing-key-file` y otra para `--vkey-file`, como en el ejemplo anterior. Para asignar una clave distinta a cada perfil, repite ambas opciones con entradas `NAME=FILE` que usen exactamente los mismos nombres de perfil:

```sh
./bursa confidential-space import \
  --address https://workload.example.internal:8080 \
  --tls-ca-file ca.pem \
  --tls-client-cert-file client.pem \
  --tls-client-key-file client-key.pem \
  --audience "$WORKLOAD_AUDIENCE" \
  --image-digest sha256:IMAGE_DIGEST \
  --kms-key "$KMS_KEY_RESOURCE" \
  --signing-key-file pool@mainnet=pool-mainnet-cold.skey \
  --signing-key-file pool@preview=pool-preview-cold.skey \
  --vkey-file pool@mainnet=pool-mainnet-cold.vkey \
  --vkey-file pool@preview=pool-preview-cold.vkey \
  --authority-key-file import-authority.key \
  --profile pool@mainnet=8 --profile pool@preview=0
```

No mezcles rutas normales con entradas `NAME=FILE`. Cada perfil debe aparecer exactamente una vez en ambas opciones de claves, y las claves de perfiles distintos deben ser diferentes. Si una ruta contiene `=`, antepón `./` para que Bursa la trate como una ruta normal.

Después de la importación, inicia la carga de trabajo sin `--import` y con una opción `--profile` por cada perfil importado. En un estado con varias claves, el conjunto de perfiles de las opciones `--profile` debe coincidir exactamente con el conjunto importado: un inicio sin perfiles, con perfiles omitidos o con perfiles adicionales falla, y `--create-profile-counter` no cambia esta regla. Esta importación multiclave crea un estado que las versiones anteriores de Bursa no pueden leer.

### Custodia Nitro

El comando `bursa nitro enclave` requiere `--signer-authority-file` junto con `--provision-authority-file`. Los dos archivos deben contener autoridades distintas:

```sh
./bursa nitro enclave \
  --server-cert-file /etc/bursa/nitro/server.pem \
  --server-key-file /etc/bursa/nitro/server-key.pem \
  --client-ca-file /etc/bursa/nitro/proxy-ca.pem \
  --provision-authority-file /etc/bursa/nitro/provision-authority.hex \
  --signer-authority-file /etc/bursa/nitro/signer-authority.hex \
  --profile PROFILE_A --profile PROFILE_B \
  --require-hybrid-tls
```

Estos archivos de autoridad aceptan entradas Ed25519 o ML-DSA-65. Repite `--profile` para servir hasta ocho perfiles con contadores independientes. El enclave solo atiende solicitudes de los perfiles configurados y vincula la evidencia de inventario y las respuestas al perfil seleccionado.

`--require-hybrid-tls` está desactivado de forma predeterminada. Esta opción hace que el enclave solo negocie X25519MLKEM768 y rechace el inicio o la conexión si la configuración TLS/HTTPS no cumple los requisitos; Bursa no continúa con una negociación clásica.

`bursa nitro proxy` admite `--socket-mode` para controlar el acceso al socket y `--require-hybrid-tls` para exigir la negociación X25519MLKEM768 con el enclave:

```sh
./bursa nitro proxy \
  --enclave-cid "$ENCLAVE_CID" \
  --region "$AWS_REGION" \
  --secret-id "$NITRO_SECRET_ID" \
  --enclave-ca-file /etc/bursa/nitro/enclave-ca.pem \
  --client-cert-file /etc/bursa/nitro/proxy.pem \
  --client-key-file /etc/bursa/nitro/proxy-key.pem \
  --enclave-server-name "$ENCLAVE_SERVER_NAME" \
  --socket /run/bursa/nitro.sock --socket-mode 0660 \
  --require-hybrid-tls
```

Use, por ejemplo, `--socket-mode 0660` para permitir el acceso al grupo; el comando rechaza los modos con permisos de escritura para todo el mundo. `--require-hybrid-tls` hace que Bursa rechace una configuración sin los requisitos TLS/HTTPS necesarios en lugar de ignorar la exigencia.

***

Explora otros comandos de Bursa

> **Categorías de comandos de Bursa**
> 1. [wallet](#wallet) &nbsp; - Comandos para generar billetera y los archivos necesarios para administrar una billetera de Cardano
> 2. [api](#api)  &emsp;&nbsp;&nbsp; - Comandos para ejecutar la API
> 3. [kes-agent](#kes-agent) - Comando para ejecutar el agente KES para un productor de bloques de Cardano
> 4. [cert](../004-cert-commands)   &emsp;&nbsp; - Comandos para generar varios certificados de Cardano
> 5. [hash](../005-hash-commands)  &nbsp;&nbsp;&nbsp; - Comandos para generar hashes criptográficos usados en Cardano
> 6. [script](../006-script-commands) &nbsp;&nbsp; - Comandos para operaciones multifirma
> 7. [address](../007-address-commands) - Comandos para trabajar con direcciones de Cardano
> 8. [key](../008-key-commands)  &emsp;&nbsp;&nbsp; - Comandos para derivar claves individuales a partir de una mnemónica
> 9. [tx](#tx) - Operaciones de transacciones
> 10. [sign](#sign) - Firma y verificación de mensajes CIP-8/CIP-30
> 11. [signer](#signer) - Servicio de firma remota

***


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
