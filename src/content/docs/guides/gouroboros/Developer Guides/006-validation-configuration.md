---
title: Byron validation configuration
description: Configure Byron size limits and understand transaction, block, and value-conservation validation behavior in Go.
---

This reference describes the Byron validation contract for size limits, required configuration, and value conservation.

## Configure Byron size limits

Create a `common.ByronSizeLimits` value from the active Byron protocol parameters and assign it to `common.VerifyConfig.ByronSizeLimits`. Each field counts bytes:

```go
import "github.com/blinklabs-io/gouroboros/ledger/common"

func newByronVerifyConfig(
	txMaxBytes uint64,
	blockMaxBytes uint64,
	headerMaxBytes uint64,
) common.VerifyConfig {
	limits := &common.ByronSizeLimits{
		MaxTxSize:     txMaxBytes,
		MaxBlockSize:  blockMaxBytes,
		MaxHeaderSize: headerMaxBytes,
	}

	config := common.VerifyConfig{
		ByronSizeLimits: limits,
	}
	return config
}
```

The three limits are inclusive. Validation accepts serialized data whose size exactly equals its limit and rejects data larger than the limit.

## Validate Byron transactions

`ByronTransaction.ValidateAgainstUtxo` accepts the size limits as its final argument:

```go
err := tx.ValidateAgainstUtxo(
	protocolMagic,
	state,
	feePolicy,
	limits,
)
```

The `limits` argument must not be `nil`. Byron transaction validation returns an error when it receives a nil pointer, before it validates the transaction. The serialized transaction, including its witnesses, must not exceed `MaxTxSize`.

Whenever `VerifyBlock` performs Byron transaction validation, set `VerifyConfig.ByronSizeLimits` unless `VerifyConfig.SkipTransactionValidation` is `true`. A nil `ByronSizeLimits` value therefore fails closed for this validation path. `SkipTransactionValidation` skips transaction validation only; it does not disable block wide size validation.

## Validate Byron main block sizes

When block wide validation runs for a Byron main block, the validator checks both serialized sizes:

- The serialized block must not exceed `MaxBlockSize`.
- The serialized block header must not exceed `MaxHeaderSize`.

Set `VerifyConfig.ByronSizeLimits` for these checks unless `VerifyConfig.SkipBlockLimitsValidation` is `true`. If the validator has block or header data to check and receives a nil value, it fails closed. `SkipBlockLimitsValidation` skips block wide limit validation only; it does not disable Byron transaction validation.

An oversized Byron transaction, main block, or main block header fails the applicable check. When the validator wraps the returned error, classify an oversized block with the exported error value and `errors.Is`:

```go
import (
	"errors"

	"github.com/blinklabs-io/gouroboros/ledger/common"
)

func isOversizedByronBlock(err error) bool {
	return errors.Is(err, common.ErrBlockSizeTooBig)
}
```

## Account for every transaction output

Byron value conservation sums every output in the transaction body. It does not stop at the prefix that `Produced()` converts into UTxOs. An output beyond that prefix still contributes to the value that validation compares with the transaction inputs and fee calculation.

Those additional outputs remain part of the transaction body and affect validation, but they do not become spendable UTxOs through `Produced()`.

---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>