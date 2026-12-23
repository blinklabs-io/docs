---
title: ネットワークの選択
description: gOuroboros で Vector ネットワークを名前で選択する方法を説明します。
---

## 概要

このページでは、gOuroboros で `vector-mainnet` と `vector-testnet` を選択する方法を説明します。Vector ネットワークは名前で検索でき、各ネットワークのブートストラップピアを使用して接続できます。

## Vector ネットワーク

次の表に、名前で選択できる Vector ネットワークを示します。

| ネットワーク | ID | ネットワークマジック | ブートストラップピア |
| --- | ---: | ---: | --- |
| `vector-mainnet` | `1` | `764824073` | `relay-0.vector.mainnet.apexfusion.org:5521`<br>`relay-1.vector.mainnet.apexfusion.org:5521` |
| `vector-testnet` | `1` | `764824073` | `relay-0.vector.testnet.apexfusion.org:5520`<br>`relay-1.vector.testnet.apexfusion.org:5520` |

## 名前によるネットワークの選択

`NetworkByName` にネットワーク名を渡すと、対応する Vector ネットワークを取得できます。

```go
network, ok := ouroboros.NetworkByName("vector-mainnet")
if !ok {
	return errors.New("network not found")
}
fmt.Println(network.Name)
```

## 数値識別子による検索

Vector ネットワークは、Cardano mainnet と `ID` `1` およびネットワークマジック `764824073` を共有します。`NetworkById(1)` と `NetworkByNetworkMagic(764824073)` は、ネットワーク一覧の先頭にある `NetworkCardanoMainnet` を返します。

Vector ネットワークを選択する場合は、数値識別子ではなく `NetworkByName` に `vector-mainnet` または `vector-testnet` を渡してください。

> **警告:** `NetworkById` または `NetworkByNetworkMagic` による検索では、Vector ネットワークは選択されません。共有された数値識別子では `NetworkCardanoMainnet` が返されます。

---
<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>