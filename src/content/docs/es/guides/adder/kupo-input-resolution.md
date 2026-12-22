---
title: Resolver entradas de transacción con Kupo o Blockfrost
description: Configure la resolución opcional de entradas con Kupo o una API compatible con Blockfrost para que los filtros de Adder coincidan con las salidas gastadas.
---

Las entradas de una transacción contienen referencias de salidas, no la dirección, los activos ni la política de la salida gastada. Adder puede consultar Kupo o una API compatible con Blockfrost para obtener esas salidas y añadirlas a cada evento de transacción como `resolvedInputs`.

Los filtros de dirección, activo y política de Cardano inspeccionan ambas colecciones:

| Campo del evento | Representa | Coincidencia habitual |
| --- | --- | --- |
| `outputs` | Salidas nuevas creadas por la transacción | Dirección receptora o de cambio |
| `resolvedInputs` | Salidas anteriores consumidas por la transacción | Remitente o activos gastados |

La resolución de entradas es opcional. Sin un proveedor, ChainSync sigue emitiendo eventos de transacción, pero una dirección que solo aparece en una salida gastada no puede coincidir. La entrada mempool puede resolver salidas creadas por otra transacción durante la misma consulta; usa Kupo para las salidas antiguas de la cadena.

## Preparar Kupo

Use una instancia de Kupo sincronizada con la misma red Cardano que Adder. Sus patrones de coincidencia deben conservar todas las salidas que Adder pueda necesitar. Un índice completo usa el patrón `*` de Kupo. Un patrón más limitado solo es adecuado cuando incluye necesariamente las salidas de los remitentes supervisados.

Adder acepta un endpoint Kupo `http` o `https`. Use un endpoint de loopback cuando Kupo se ejecute en el mismo host. Guarde esta configuración como `adder.yaml`:

```yaml
input: chainsync
kupo_url: http://127.0.0.1:1442

plugins:
  input:
    chainsync:
      network: mainnet
```

El valor de nivel superior `kupo_url` actúa como respaldo para las entradas que admiten Kupo. Para configurar una entrada de forma independiente, use `plugins.input.chainsync.kupo-url` o `plugins.input.mempool.kupo-url`. También puede establecer el endpoint compartido en el entorno:

```sh
export KUPO_URL=http://127.0.0.1:1442
```

## Configurar un proveedor compatible con Blockfrost

ChainSync puede usar Kupo o un proveedor compatible con Blockfrost, pero no ambos a la vez. Configure Blockfrost con `--input-chainsync-blockfrost-url` o `plugins.input.chainsync.blockfrost-url`. La URL debe terminar en `/api/v0`, no puede incluir credenciales, consultas ni fragmentos y debe usar HTTPS, salvo HTTP en una dirección de loopback literal para pruebas. Si `KUPO_URL` global selecciona Kupo, establezca `kupo-url` de ChainSync como `""` para seleccionar Blockfrost.

## Coincidir con una dirección de remitente

Establezca `SENDER_ADDRESS` en una dirección de pago o de stake cuyo UTxO consuma una transacción. Para comprobar claramente la resolución, elija una transacción que no cree una salida nueva en esa misma dirección; de lo contrario, la coincidencia de una salida normal ocultaría si funcionó la resolución de entradas.

```sh
export SENDER_ADDRESS=addr1q...

adder \
  --config adder.yaml \
  --filter-type input.transaction \
  --filter-address "$SENDER_ADDRESS"
```

Cuando llega la transacción, Adder solicita al proveedor seleccionado cada salida referenciada. Adder conserva el orden de las entradas y solo acepta datos del proveedor que incluyan todas las salidas solicitadas. El filtro coincide cuando una salida resuelta usa `SENDER_ADDRESS`, aunque ninguna salida nueva de la transacción lo haga.

Si el proveedor no está disponible, está atrasado respecto al nodo o no devuelve una salida referenciada, Adder considera que sus datos no están disponibles. Cuando falla la búsqueda o los datos están incompletos, ChainSync continúa con el evento de transacción sin entradas resueltas. Adder omite la resolución para transacciones phase-2 no válidas. La entrada mempool puede conservar otras entradas que haya resuelto correctamente. Compruebe la sincronización del proveedor y los patrones de coincidencia antes de cambiar el filtro de Adder.

Una transacción de ChainSync emitida sin entradas resueltas no se reintenta cuando el proveedor se recupera. Una transacción que permanezca en mempool tampoco se vuelve a procesar en consultas posteriores. Cuando la integridad de los datos sea necesaria, reproduzca los datos de origen afectados después de sincronizar el proveedor.

---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
