---
title: Transaction submission wire size limits
description: Configure and validate transaction submission wire sizes, including the ledger allowance for wire overhead.
---

This reference describes the size contract for the `protocol/txsubmission` protocol. It distinguishes the ledger transaction limit from the larger wire limit used while peers advertise, send, decode, and validate transactions.

## Size limits

`MaxTxSizeBytes` represents the maximum transaction size defined by the ledger. The transaction submission protocol accepts a wire representation that includes a fixed allowance for wire overhead:

```text
MaxTxWireSizeBytes = MaxTxSizeBytes + TxSizeDiscrepancyBytes
TxSizeDiscrepancyBytes = 32
```

`MaxTxWireSizeBytes` is the accepted transaction wire-size ceiling. The `32` byte allowance accounts for the difference between the ledger transaction size and the size that the transaction submission protocol advertises or receives on the wire. It does not change the ledger's `MaxTxSizeBytes` value.

## Configuration

Set `Config.MaxTxSize` when an application needs to provide an explicit transaction submission limit:

```go
cfg := txsubmission.Config{
	MaxTxSize: txsubmission.MaxTxWireSizeBytes,
}
```

The configuration uses `MaxTxWireSizeBytes` when `Config.MaxTxSize` is zero, negative, or greater than the wire-size ceiling. A positive value at or below `MaxTxWireSizeBytes` remains the configured limit.

Applications that derive the limit from the ledger's `max_TX_SIZE` must add `TxSizeDiscrepancyBytes` before comparing the value with transaction bytes received through `protocol/txsubmission`:

```go
ledgerMaxTxSize := txsubmission.MaxTxSizeBytes
acceptedWireSize := ledgerMaxTxSize + txsubmission.TxSizeDiscrepancyBytes

cfg := txsubmission.Config{
	MaxTxSize: acceptedWireSize,
}
```

The application must use the resulting wire size for transaction submission validation. It must not add the allowance to the ledger value when applying ledger rules or when sizing the pending-message window.

## Wire-size validation

The wire-size ceiling applies at each transaction submission boundary:

- The server accepts a `ReplyTxIds` advertised transaction size only when it does not exceed `MaxTxWireSizeBytes`.
- The server accepts a `ReplyTxs` transaction body only when its body length does not exceed `MaxTxWireSizeBytes`.
- Decoded transaction bytes must remain within `MaxTxWireSizeBytes`.
- A client validates transaction bodies that it produces for `ReplyTxs` against `MaxTxWireSizeBytes`.
- The difference between an advertised transaction size and its transaction body may be no more than `TxSizeDiscrepancyBytes`, which is `32` bytes.

Malformed replies and replies that exceed these limits fail validation. The wire-size allowance does not provide a workaround for invalid transaction data or oversized reply fields.

## Pending-message accounting

The wire-size ceiling does not widen pending-message accounting. `MaxPendingMessageBytes` and the full pending or ingress window remain based on the ledger limit, `MaxTxSizeBytes`.

Applications must therefore apply two separate limits:

1. Use `MaxTxWireSizeBytes` for transaction submission wire-size checks and decoded transaction bytes.
2. Use `MaxTxSizeBytes` as the basis for `MaxPendingMessageBytes` and the full pending or ingress window.

A transaction can use the `32` byte wire allowance without changing the pending-message or ingress accounting derived from the ledger transaction size.

---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>