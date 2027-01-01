---
title: Distribución de plugins de Dingo
description: Instala, verifica y administra plugins externos firmados para Dingo.
---

# Distribución de plugins

Los plugins externos son ejecutables independientes que proporcionan una capacidad al nodo, como un rol de almacenamiento o una API. Los equipos de plugins publican artefactos OCI firmados. `dingo plugin` instala estos artefactos y `plugins.lock` fija exactamente los plugins que el nodo puede ejecutar.

Esta guía describe la instalación y la administración de plugins.

## Qué hace una instalación

```sh
dingo plugin install ghcr.io/blinklabs-io/dingo-plugin-<name>:v0.1.0
```

1. Resuelve la etiqueta al resumen (`digest`) del índice de imagen firmado de la versión. La referencia necesita una etiqueta o un resumen; Dingo no usa `latest` implícitamente.
2. Busca en el registro un paquete Sigstore almacenado junto al resumen y acepta la versión únicamente cuando el paquete acredita ese resumen y una [identidad de confianza](#política-de-confianza) la firma. Cuando la referencia usa una etiqueta `vX.Y.Z`, la versión del manifiesto firmado debe coincidir exactamente con la etiqueta, por ejemplo, `v0.104.1` debe identificar un manifiesto cuya versión sea `v0.104.1`; si no coincide, Dingo rechaza la instalación antes de escribir archivos. Las referencias por resumen (`digest`) y las etiquetas que no siguen `vX.Y.Z`, como `latest`, no activan esta comprobación. Dingo también rechaza una versión cuando falta el paquete o ninguna identidad de confianza la firma.
3. Descarga la compilación para el `os/arch` del equipo y la descomprime. Dingo comprueba cada objeto de datos contra su resumen, por lo que el índice firmado cubre los archivos descomprimidos.
4. Muestra el plugin, la identidad firmante, las capacidades y los permisos solicitados, y solicita confirmación. `--yes` confirma sin solicitar respuesta, una opción necesaria para instalaciones no interactivas.
5. Instala el plugin en `<dir>/<name>/<digest>/` y lo registra en `plugins.lock`. Dingo elimina las versiones anteriores del mismo plugin.

`--platform os/arch` instala la compilación de otra plataforma.

## Comandos

| Comando | Función |
| --- | --- |
| `dingo plugin install <ref>` | Verifica e instala una versión y la fija en el bloqueo. La opción `--yes` confirma sin interacción y `--platform os/arch` elige otra plataforma. |
| `dingo plugin list` | Muestra los plugins fijados y si sus archivos coinciden con el bloqueo (`ok`, `mismatch`, `missing`), además de los directorios que el bloqueo no nombra (`unlocked`). |
| `dingo plugin remove <name>` | Elimina el plugin y su entrada del bloqueo. |
| `dingo plugin verify [name]` | Comprueba los archivos del disco contra el bloqueo, igual que el nodo al iniciar. `--online` también descarga el resumen fijado, vuelve a verificar su firma y confirma que los archivos instalados pertenecen a esa versión firmada. |
| `dingo plugin update [name]` | Sin `--to`, selecciona automáticamente la etiqueta `vX.Y.Z` más alta y rechaza el candidato si es más antiguo que la versión instalada. También rechaza la actualización automática cuando la versión instalada no sigue estrictamente `vX.Y.Z`, porque no puede ordenarla. `--to <tag>` selecciona explícitamente la etiqueta indicada y permite instalar de forma intencional una versión anterior. La nueva versión debe tener una firma de una identidad de confianza. Si solicita más permisos que los concedidos, Dingo los muestra y vuelve a solicitar aprobación; de lo contrario, concede los permisos declarados por la nueva versión, siempre que estén dentro de la concesión anterior. `verify --online` y `update` usan la plataforma registrada en el bloqueo. |

`verify` y `update` sin un nombre actúan sobre todos los plugins fijados.

## Política de confianza

De forma predeterminada, una instalación acepta únicamente la identidad de firma de versiones de Blink Labs: GitHub Actions ejecuta el flujo de trabajo `release.yml` de `blinklabs-io/dingo-plugins` sobre una etiqueta `vX.Y.Z` y su emisor OIDC certifica la identidad.

La configuración de `pluginStore.trust` permite que una bifurcación acepte su propio flujo de trabajo de versiones. Cada identidad especifica un emisor y un patrón; el sujeto del certificado debe coincidir por completo con ese patrón.

La comprobación de firmas necesita la raíz de confianza de Sigstore. De forma predeterminada, Dingo la obtiene mediante TUF y necesita acceso a la red. La verificación sin conexión requiere que `pluginStore.trust.trustedRoot` contenga la ruta a un archivo local `trusted_root.json`.

Dingo accede a los registros de forma anónima. Los registros privados no son compatibles.

## `plugins.lock`

`plugins.lock` usa JSON, tiene como valor predeterminado `<dir>/plugins.lock` y solo `dingo plugin` lo escribe. Para cada plugin, registra el repositorio, la versión, la plataforma, el resumen del índice firmado, el SHA-256 del ejecutable instalado y de `manifest.json`, y los permisos concedidos. El archivo admite su inclusión en el repositorio.

Los comandos que modifican el archivo mantienen un bloqueo exclusivo en `plugins.lock.guard`, junto a `plugins.lock`, para que dos instalaciones simultáneas no sobrescriban la entrada de la otra.

El nodo solo resuelve el ejecutable de un plugin desde el bloqueo. Al iniciar, y durante `dingo plugin verify`, Dingo rechaza un plugin cuando falla una de estas condiciones:

- El plugin aparece en el bloqueo.
- Existe `<dir>/<name>/<digest>/` y contiene archivos normales, no enlaces simbólicos.
- Los valores SHA-256 del ejecutable y de `manifest.json` coinciden con los del bloqueo.
- Los archivos no permiten escritura al grupo ni a otros usuarios. En Unix, el usuario actual o `root` debe poseer cada directorio desde el directorio de la versión hasta la raíz del sistema de archivos, y esos directorios no deben permitir escritura al grupo ni a otros usuarios, salvo cuando tienen el bit `sticky`. Si el directorio del almacén usa un enlace simbólico, Dingo sigue el enlace y comprueba ambas cadenas.

Estas comprobaciones impiden que otro usuario sustituya el ejecutable validado por otro.

Una negativa detiene el nodo antes de que ejecute el plugin. Un bloqueo ilegible o no reconocido también produce un error; Dingo nunca lo trata como un bloqueo vacío que permita o prohíba todo.

La configuración de la capacidad selecciona un plugin instalado mediante su nombre. Actualmente, el nodo inicia proveedores externos para `plugins.storage.backup`, por lo que `plugins.storage.backup.provider: <name>` contiene el nombre del plugin. La selección no debe definir `command` ni `permissions`: el bloqueo proporciona esos valores y Dingo rechaza una selección que los establezca para impedir que se omita el bloqueo.

Dingo comprueba el bloqueo para cada selección de plugin, sin importar su capacidad. Rechaza un proveedor que establezca su propio `command` y no aparezca en el bloqueo, salvo cuando la configuración habilita `pluginStore.allowDev`, porque ningún proceso ha validado ese ejecutable.

### Permisos

El manifiesto declara el máximo de permisos que puede tener un plugin. El bloqueo registra los permisos concedidos, que incluyen todos los permisos declarados por el manifiesto, salvo que un operador edite el bloqueo para reducirlos. El nodo entrega la concesión al plugin y produce un error de inicio si supera los permisos del propio manifiesto. Los permisos no crean un entorno aislado: el nodo no confina el proceso.

## Plugins de desarrollo

```yaml
pluginStore:
  allowDev: true
plugins:
  storage:
    backup:
      provider: file:///home/me/src/my-plugin/dingo-plugin-myplugin
```

Un proveedor `file://` ejecuta un archivo local sin instalación, comprobación de firma ni bloqueo. Solo funciona con `pluginStore.allowDev` (`--plugin-allow-dev`) y registra una advertencia al iniciar. Dingo obtiene el nombre del plugin del nombre del archivo, sin el prefijo `dingo-plugin-`, y una URI de destino de copia de seguridad usa ese nombre como esquema (`myplugin://bucket/prefix`). La producción no debe usar esta opción.

## Configuración

| Configuración | Flag | Variable de entorno | Valor predeterminado |
| --- | --- | --- | --- |
| `pluginStore.dir` | `--plugin-dir` | `DINGO_PLUGIN_STORE_DIR` | `.dingo-plugins` |
| `pluginStore.lockFile` | `--plugin-lock-file` | `DINGO_PLUGIN_STORE_LOCK_FILE` | `<dir>/plugins.lock` |
| `pluginStore.allowDev` | `--plugin-allow-dev` | `DINGO_PLUGIN_STORE_ALLOW_DEV` | `false` |
| `pluginStore.trust.trustedRoot` | `--plugin-trusted-root` | `DINGO_PLUGIN_STORE_TRUSTED_ROOT` | raíz pública mediante TUF |
| `pluginStore.trust.identities` | Solo YAML | — | flujo de trabajo de versiones de Blink Labs |

El bloque completo figura en `dingo.yaml.example`.

## Resolución de problemas

- **`has no signature` o `no trusted signature`**: la versión no incluye un paquete Sigstore o ninguna identidad de confianza firmó uno. El mensaje enumera el motivo por el que falló cada paquete.
- **`fetch Sigstore trusted root`**: Dingo no pudo descargar la raíz de TUF. La configuración de `trustedRoot` permite trabajar sin conexión.
- **`does not match the plugin lock`**: un archivo cambió después de la instalación, falta el directorio de la versión o los archivos permiten escritura al grupo o a cualquier usuario. `dingo plugin verify <name>` muestra el estado; la reinstalación con `dingo plugin install` lo corrige.
- **`plugin has no build for <os/arch>`**: la versión no publica una compilación para esa plataforma. `--platform` instala otra, pero Dingo no ejecuta esa compilación en la plataforma actual.

---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
