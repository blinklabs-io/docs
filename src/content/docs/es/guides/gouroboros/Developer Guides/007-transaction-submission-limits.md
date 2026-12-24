---
title: Límites de tamaño de Transaction Submission
description: Configura los límites de tamaño de transacciones y aplica el contrato de tamaño de cable de Transaction Submission en gOuroboros.
---

Esta referencia describe los límites de tamaño que `protocol/txsubmission` utiliza para anunciar, validar y decodificar transacciones. Distingue el tamaño máximo de transacción del ledger del tamaño máximo que el protocolo acepta en el cable.

## Límites de tamaño

`MaxTxSizeBytes` representa el tamaño máximo de una transacción que establece el ledger. `TxSizeDiscrepancyBytes` establece una tolerancia pública de `32` bytes para la diferencia entre el tamaño anunciado y el tamaño de la representación de la transacción en el cable.

`MaxTxWireSizeBytes` representa el límite de tamaño que `protocol/txsubmission` acepta en el cable:

```text
MaxTxWireSizeBytes = MaxTxSizeBytes + TxSizeDiscrepancyBytes
```

Por tanto, una aplicación que derive su límite a partir de `max_TX_SIZE` del ledger debe sumar `TxSizeDiscrepancyBytes` para aceptar transacciones de tamaño máximo en el cable. La aplicación debe utilizar `MaxTxWireSizeBytes` cuando necesite el límite de tamaño aceptado por Transaction Submission, en lugar de utilizar directamente `MaxTxSizeBytes`.

## Configuración de `Config.MaxTxSize`

`Config.MaxTxSize` configura el límite de tamaño de transacción que utiliza el cliente o el servidor de Transaction Submission. `Config.effectiveMaxTxSize` aplica estas reglas:

- Cuando `Config.MaxTxSize` vale cero, utiliza `MaxTxWireSizeBytes`.
- Cuando `Config.MaxTxSize` es negativo, utiliza `MaxTxWireSizeBytes`.
- Cuando `Config.MaxTxSize` supera `MaxTxWireSizeBytes`, utiliza `MaxTxWireSizeBytes`.
- Cuando `Config.MaxTxSize` se encuentra dentro del límite, utiliza el valor configurado.

El valor predeterminado y el valor máximo efectivo coinciden con `MaxTxWireSizeBytes`. Una aplicación puede seleccionar explícitamente ese límite mediante los nombres públicos:

```go
cfg := txsubmission.Config{
	MaxTxSize: txsubmission.MaxTxWireSizeBytes,
}
```

## Comprobaciones del protocolo

Transaction Submission aplica `MaxTxWireSizeBytes` a todas las medidas de tamaño que determinan si una transacción puede circular:

- El servidor rechaza un tamaño anunciado en `ReplyTxIds` solo cuando supera `MaxTxWireSizeBytes`.
- El servidor valida la longitud del cuerpo de cada `ReplyTxs` contra `MaxTxWireSizeBytes`.
- El cliente valida los cuerpos de `ReplyTxs` que produce contra `MaxTxWireSizeBytes`.
- La validación de los bytes de transacción decodificados utiliza el límite derivado de `MaxTxWireSizeBytes`.
- La comprobación entre el tamaño anunciado y el cuerpo decodificado permite una diferencia de hasta `TxSizeDiscrepancyBytes`, es decir, `32` bytes.

Estas comprobaciones permiten que una transacción cuyo tamaño de ledger alcanza `MaxTxSizeBytes` incluya la discrepancia de representación del cable sin superar el límite aceptado.

## Contabilidad de mensajes pendientes

La contabilidad de `MaxPendingMessageBytes` no utiliza `MaxTxWireSizeBytes`. La ventana de entrada completa y los mensajes pendientes siguen calculándose con `MaxTxSizeBytes`.

Esta separación mantiene dos contratos distintos:

- `MaxTxWireSizeBytes` limita los tamaños anunciados, los cuerpos de `ReplyTxs` y los bytes de transacción decodificados.
- `MaxTxSizeBytes` determina el presupuesto de mensajes pendientes y de la ventana completa.

Las aplicaciones deben sumar los `32` bytes de `TxSizeDiscrepancyBytes` al derivar un límite de aceptación de Transaction Submission desde `max_TX_SIZE` del ledger, pero deben conservar `MaxTxSizeBytes` para la contabilidad de mensajes pendientes y de la ventana de entrada.

---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>