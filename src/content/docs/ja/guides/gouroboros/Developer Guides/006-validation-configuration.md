---
title: Byron の検証設定
description: Byron のトランザクション、メインブロック、ヘッダーのサイズ制限と値の保存を設定します。
---

このリファレンスでは、Byron の検証に使用するサイズ制限、必須設定、検証のスキップ範囲、値の保存を説明します。

## Byron のサイズ制限を設定する

`common.ByronSizeLimits` は、Byron のプロトコルパラメーターに対応するバイト単位の上限を保持します。呼び出し元は、この構造体へのポインターを `VerifyConfig.ByronSizeLimits` に設定します。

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

各上限は包含的です。シリアライズ後のサイズが設定値と等しい場合、検証はその値を受け入れます。設定値を超えるサイズは拒否します。

- `MaxTxSize` は、証人を含むシリアライズ済み Byron トランザクション全体に適用されます。
- `MaxBlockSize` は、シリアライズ済み Byron メインブロック全体に適用されます。
- `MaxHeaderSize` は、シリアライズ済み Byron メインブロックヘッダーに適用されます。

## Byron トランザクションの検証

`ByronTransaction.ValidateAgainstUtxo(..., limits)` は、`limits` に nil を指定するとエラーを返します。メソッドは他のトランザクション検証を実行する前に、シリアライズ済みトランザクションのサイズを `limits.MaxTxSize` と比較します。サイズが上限を超えると、トランザクションを拒否します。

`VerifyConfig.SkipTransactionValidation` が `false` の場合、`VerifyBlockState` による Byron トランザクション検証には `VerifyConfig.ByronSizeLimits` が必要です。`ByronSizeLimits` が nil の場合、検証は設定エラーで失敗します。

## Byron ブロックとヘッダーの検証

`VerifyBlock` による完全な検証では、`VerifyBlockState` が Byron メインブロックのシリアライズ済みブロック全体を `MaxBlockSize` と比較し、シリアライズ済みヘッダーを `MaxHeaderSize` と比較します。どちらかのサイズが上限を超えると、検証はブロックを拒否します。これらのサイズ確認には、`VerifyConfig.ByronSizeLimits` が必要です。サイズ確認の対象データがある状態でこの設定が nil の場合、検証は設定エラーで失敗します。

検証のスキップ範囲は次のとおりです。

| フラグ | スキップする確認 | スキップしない確認 |
| --- | --- | --- |
| `SkipTransactionValidation` | Byron トランザクション検証と `MaxTxSize` | ブロックとヘッダーのサイズ確認 |
| `SkipBlockLimitsValidation` | Byron メインブロックの `MaxBlockSize` と `MaxHeaderSize` | `MaxTxSize` とその他のトランザクション検証 |

## サイズ超過エラーを分類する

呼び出し元は `errors.Is(err, common.ErrBlockSizeTooBig)` を使用して、Byron ブロックのサイズ超過エラーを分類できます。

```go
import "errors"

if errors.Is(err, common.ErrBlockSizeTooBig) {
	// サイズ超過の Byron ブロックを処理する
}
```

## すべての出力を対象にした値の保存

Byron の値の保存では、トランザクション本文のすべての出力を合計します。`Produced()` が返す接頭辞を超える出力も入力値との比較に含めます。本文の全出力の合計が入力値を超えるトランザクションは拒否されます。

---
<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>