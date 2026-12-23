---
title: Configuración de validación de Byron
description: Configura los límites de tamaño de Byron y las reglas de validación de transacciones, bloques y encabezados.
---

Esta guía describe la configuración necesaria para validar datos de la era Byron con gOuroboros. Cubre los límites de tamaño de transacciones, bloques y encabezados, el comportamiento de las omisiones de validación y la conservación del valor de todas las salidas de una transacción.

## Configuración de límites de tamaño

`common.ByronSizeLimits` contiene los límites de tamaño en bytes que usa la validación de Byron. `MaxTxSize`, `MaxBlockSize` y `MaxHeaderSize` son límites inclusivos: la validación acepta un valor cuyo tamaño sea igual al límite y rechaza un valor que lo supere.

Asigna un puntero a `ByronSizeLimits` mediante `VerifyConfig.ByronSizeLimits`:

```go
limits := &common.ByronSizeLimits{
	MaxTxSize:     maxTxSize,
	MaxBlockSize:  maxBlockSize,
	MaxHeaderSize: maxHeaderSize,
}

config := common.VerifyConfig{
	ByronSizeLimits: limits,
}
```

Los valores deben corresponder a los parámetros de protocolo Byron adoptados por la red que se está validando. La configuración no asigna valores predeterminados ni interpreta un puntero `nil` como ausencia de límites opcionales.

## Validación de transacciones Byron

`ByronTransaction.ValidateAgainstUtxo` recibe los límites como su cuarto argumento:

```go
func (t *ByronTransaction) ValidateAgainstUtxo(
	protocolMagic uint32,
	state common.UtxoState,
	feePolicy *common.ByronTxFeePolicy,
	limits *common.ByronSizeLimits,
) error
```

El argumento `limits` no puede ser `nil`. Cuando la validación recibe un puntero `nil`, devuelve un error de configuración antes de validar la transacción. La transacción serializada completa, incluidos sus testigos, no puede superar `limits.MaxTxSize`.

La conservación del valor suma el valor de cada salida del cuerpo de la transacción. `Produced()` puede exponer solo el prefijo de salidas que se convierte en UTxO, pero la validación también incluye las salidas posteriores. Por tanto, una salida que no aparece en el resultado de `Produced()` todavía cuenta para el valor total de la transacción y puede hacer que la validación rechace la transacción si el valor de las salidas supera el valor de las entradas.

## Validación de bloques Byron

`VerifyBlock` aplica la configuración a la validación del bloque y `VerifyBlockState` comprueba el estado del bloque. Para un `ByronMainBlock`, estas comprobaciones usan el tamaño exacto de los bytes serializados:

- `MaxBlockSize` limita el bloque completo.
- `MaxHeaderSize` limita el encabezado del bloque.

La validación rechaza un bloque o un encabezado que supere su límite correspondiente. Un tamaño igual al límite se acepta.

Cuando el bloque supera `MaxBlockSize`, el error permite comprobar `common.ErrBlockSizeTooBig` sin comparar el texto del error:

```go
if errors.Is(err, common.ErrBlockSizeTooBig) {
	// Handle an oversized Byron block.
}
```

## Omisión explícita de comprobaciones

La validación falla cerrada cuando falta `ByronSizeLimits` y la comprobación correspondiente permanece activa:

- `SkipTransactionValidation` debe ser `false` para validar transacciones Byron. En ese caso, la validación requiere `VerifyConfig.ByronSizeLimits` y también usa `MaxTxSize`.
- `SkipBlockLimitsValidation` debe ser `false` para validar los límites del bloque. En ese caso, `VerifyBlockState` requiere `VerifyConfig.ByronSizeLimits` para comprobar `MaxBlockSize` y `MaxHeaderSize` en un `ByronMainBlock`.

Activa la omisión solo cuando el flujo de validación proporciona otra garantía para la comprobación omitida:

```go
config := common.VerifyConfig{
	ByronSizeLimits:           limits,
	SkipTransactionValidation: false,
	SkipBlockLimitsValidation: false,
}
```

`SkipTransactionValidation` omite la validación de transacciones; no omite por sí solo los límites del bloque. `SkipBlockLimitsValidation` omite las comprobaciones de tamaño de bloque y encabezado; no omite por sí solo la validación de las transacciones Byron. El código que llama directamente a `VerifyBlockState` debe aplicar la misma configuración y las mismas omisiones.

---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>