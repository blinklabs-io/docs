---
title: Guía de línea de comandos de direcciones
description: Guía de línea de comandos de Bursa para trabajar con direcciones de Cardano.
---

<a name="address"></a>

Guía de línea de comandos de Bursa para trabajar con direcciones de Cardano.

## Direcciones
Bursa se puede usar para generar direcciones de billetera de Cardano a partir de una clave de verificación de pago a través del comando `build`. Bursa también se puede usar para analizar direcciones y mostrar sus componentes usando `info`.

> **Bursa soporta todos los tipos de direcciones CIP-0019:**
> - Direcciones base (credenciales de pago + stake)
> - Direcciones enterprise (solo pago)
> - Direcciones pointer (pago + puntero de stake)
> - Direcciones de recompensa (solo stake)
> - Direcciones Byron/Bootstrap (legado)

#### Construcción de dirección
Bursa acepta `mainnet`, `preprod`, `preview`, `musashi` y `dijkstra` como valores de red. Las solicitudes de API afectadas (`POST /api/script/create`, `POST /api/script/address` y `POST /api/address/build`) también aceptan esos valores y, cuando reciben `testnet`, lo rechazan con un error de validación HTTP 400.
- Direcciones base (credenciales de pago + stake)
```bash
./bursa address build --payment-key payment.vkey --stake-key stake.vkey --network mainnet
```

- Direcciones enterprise (solo pago)
Las direcciones enterprise contienen solo una credencial de pago y ninguna credencial de stake.
Son útiles para pagos simples sin delegación de staking.

```bash
./bursa address build --payment-key payment.vkey --network mainnet --type enterprise
```

- Direcciones de recompensa (solo stake)
```bash
./bursa address build --stake-key stake.vkey --network mainnet --type reward
```

> **Entrada de clave de verificación:** `--payment-key` requiere un archivo de envoltorio de clave de verificación de `cardano-cli` para pagos y `--stake-key` requiere un archivo de envoltorio de clave de verificación de `cardano-cli` para stake. Los comandos de dirección afectados rechazan valores de clave bech32 o hex sin envoltorio y envoltorios de otro rol.

#### Información de dirección
Podemos usar el comando `address info` para mostrar información sobre una dirección de Cardano.
Las credenciales se muestran en formatos bech32 y hex.

- Ejemplo de dirección base:
```bash
./bursa address info addr1qx2fxv2umyhttkxyxp8x0dlpdt3k6cwng5pxj3jhsydzer...
  ```

- Ejemplo de dirección de stake:
```bash
./bursa address info stake1uy9ggsc9qls4pu46g9...
```

***

Explora otros comandos de Bursa

> **Categorías de comandos de Bursa**
> 1. [wallet](../003-commands) &nbsp; - Comandos para generar billetera y los archivos necesarios para administrar una billetera de Cardano
> 2. [api](../003-commands)  &emsp;&nbsp;&nbsp; - Comandos para ejecutar la API
> 3. [kes-agent](../003-commands#kes-agent) - Comando para ejecutar el agente KES para un productor de bloques de Cardano
> 4. [cert](../004-cert-commands)   &emsp;&nbsp; - Comandos para generar varios certificados de Cardano
> 5. [hash](../005-hash-commands)  &nbsp;&nbsp;&nbsp; - Comandos para generar hashes criptográficos usados en Cardano
> 6. [script](../006-script-commands) &nbsp;&nbsp; - Comandos para operaciones multifirma
> 7. [address](#address) - Comandos para trabajar con direcciones de Cardano
> 8. [key](../008-key-commands)  &emsp;&nbsp;&nbsp; - Comandos para derivar claves individuales a partir de una mnemónica
> 9. [tx](../003-commands#tx) - Operaciones de transacciones sin conexión
> 10. [sign](../003-commands#sign) - Firma y verificación de mensajes CIP-8/CIP-30
> 11. [signer](../003-commands#signer) - Servicio de firma remota

***


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
