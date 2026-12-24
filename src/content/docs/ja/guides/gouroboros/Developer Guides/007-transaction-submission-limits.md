---
title: トランザクション送信のサイズ制限
description: トランザクション送信で使用する台帳サイズ、ワイヤーサイズ、設定値の関係を説明します。
---

このリファレンスでは、`protocol/txsubmission` がトランザクションをリレーするときに使用するサイズ制限と、`Config.MaxTxSize` の設定動作を説明します。台帳上のトランザクションサイズと、送信メッセージで受け入れるワイヤーサイズは異なります。

## 台帳サイズとワイヤーサイズ

`MaxTxSizeBytes` は、台帳が許可するトランザクションサイズです。送信メッセージにはワイヤー表現の差分があるため、`protocol/txsubmission` は次の上限を使用します。

```text
TxSizeDiscrepancyBytes = 32
MaxTxWireSizeBytes = MaxTxSizeBytes + TxSizeDiscrepancyBytes
```

`MaxTxWireSizeBytes` は、送信時に受け入れるトランザクションの最大ワイヤーサイズです。台帳の最大サイズを超えるように見える広告サイズまたは本文サイズでも、`MaxTxWireSizeBytes` 以下であれば、`TxSizeDiscrepancyBytes` の範囲内のワイヤー差分として扱います。

## `Config.MaxTxSize` の動作

`Config.MaxTxSize` は、接続で使用するトランザクションサイズの上限を指定します。実効値は次の規則で決まります。

- `MaxTxSize` が 0 または負の場合、実効値は `MaxTxWireSizeBytes` です。
- `MaxTxSize` が `MaxTxWireSizeBytes` より大きい場合、実効値は `MaxTxWireSizeBytes` に制限されます。
- `MaxTxSize` に正の値を指定し、その値が `MaxTxWireSizeBytes` 以下である場合、その値を使用します。

ワイヤーサイズの上限を明示する場合は、公開定数を使用します。

```go
cfg := txsubmission.Config{
	MaxTxSize: txsubmission.MaxTxWireSizeBytes,
}
```

`MaxTxSize` を指定しない `Config` では、サイズ上限に `MaxTxWireSizeBytes` を使用します。

## `txsubmission` のサイズ検証

サーバーとクライアントは、次の項目に `MaxTxWireSizeBytes` を適用します。

- `ReplyTxIds` で広告するトランザクションサイズ
- サーバーは、受信した `ReplyTxs` 本文のバイト数を実効 `Config.MaxTxSize` に照らして検証します。実効値はデフォルトで `MaxTxWireSizeBytes` となり、これを上限としますが、より小さい値に設定できます。
- デコードしたトランザクションのバイト数
- クライアントが生成する `ReplyTxs` 本文のバイト数

広告サイズとデコード後のトランザクション本文のサイズには、`TxSizeDiscrepancyBytes` 以下の差を許可します。差が 32 バイトを超える場合、ワイヤー表現の差分として扱わず、サイズ検証で拒否します。

## 保留メッセージと受信ウィンドウの計上

ワイヤーサイズの検証は、保留メッセージと受信ウィンドウの計上方法を変更しません。`MaxPendingMessageBytes` は引き続き台帳の `MaxTxSizeBytes` を基準にします。保留中のメッセージ全体と ingress window の計上も、`MaxTxSizeBytes` に基づきます。

台帳の `max_TX_SIZE` から受け入れ可能なワイヤーサイズを算出するアプリケーションは、`max_TX_SIZE + TxSizeDiscrepancyBytes` として 32 バイトを加算してください。保留メッセージと受信ウィンドウの計上には、引き続き台帳サイズを使用します。


---
<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>