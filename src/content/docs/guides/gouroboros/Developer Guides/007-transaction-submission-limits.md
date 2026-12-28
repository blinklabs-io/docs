---
title: Transaction submission wire-size limits
description: Configure transaction submission size limits and distinguish wire-size validation from pending-message accounting in Go.
---

This guide describes the transaction submission size contract for gOuroboros integrations.

## Wire-size limits

`MaxTxSizeBytes` defines the ledger transaction size limit. Transaction submission adds the
`TxSizeDiscrepancyBytes` allowance for wire encoding. `TxSizeDiscrepancyBytes` is exactly `32`
bytes, and `MaxTxWireSizeBytes` defines the resulting wire-size ceiling:

```text
MaxTxWireSizeBytes = MaxTxSizeBytes + TxSizeDiscrepancyBytes
```

Use `MaxTxWireSizeBytes` when an integration validates the bytes carried on the wire. The
additional `32` bytes account for the difference between an advertised transaction size and the
decoded transaction body.

## Configure the transaction size

`Config.MaxTxSize` controls the effective transaction size used by transaction submission. The
configuration uses `MaxTxWireSizeBytes` when `MaxTxSize` is zero, negative, or greater than the
wire-size ceiling. Transaction submission keeps a positive value at or below `MaxTxWireSizeBytes`.

```go
config := txsubmission.Config{
	MaxTxSize: txsubmission.MaxTxWireSizeBytes,
}
```

Transaction submission derives its decoded transaction limit from `MaxTxWireSizeBytes`. This keeps
decoded-byte validation aligned with the maximum accepted transaction wire size.

## Transaction reply validation

The transaction submission server and client apply `MaxTxWireSizeBytes` to these values:

- Advertised sizes in `ReplyTxIds`.
- The server validates received `ReplyTxs` body lengths against the effective `Config.MaxTxSize`. This effective value defaults to and is capped at `MaxTxWireSizeBytes` but may be configured lower.
- Decoded transaction bytes.
- Reply bodies that the client produces.

The server checks advertised `ReplyTxIds` sizes against the global `MaxTxWireSizeBytes` ceiling and checks
received `ReplyTxs` bodies against effective `Config.MaxTxSize`. `Config.MaxTxSize` defaults to
`MaxTxWireSizeBytes`, and the server caps the effective value at that ceiling. A lower positive
configuration may reject smaller bodies. The advertised size and decoded body may differ by no more than
`TxSizeDiscrepancyBytes`, or `32` bytes. An advertised size or received body above its applicable
limit, or a difference above the `32`-byte allowance, fails validation.

Malformed replies also fail validation. Applications must handle these validation failures
without bypassing the transaction submission size checks.

## Pending-message and ingress-window accounting

Wire-size validation does not widen pending-message or ingress-window accounting.
`MaxPendingMessageBytes` and full pending or ingress-window calculations continue to use
`MaxTxSizeBytes`, not `MaxTxWireSizeBytes`. Do not add `TxSizeDiscrepancyBytes` to these
accounting limits.

When an application derives limits from the ledger's `max_TX_SIZE`, add `32` bytes to derive the
accepted transaction wire-size limit. Keep the ledger value unchanged when deriving pending-message
or ingress-window limits.


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>