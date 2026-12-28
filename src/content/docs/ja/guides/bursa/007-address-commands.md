---
title: アドレスコマンドラインガイド
description: Cardanoアドレスを扱うためのBursaコマンドラインガイド。
---

<a name="address"></a>

Cardanoアドレスを扱うためのBursaコマンドラインガイド。

## アドレス
Bursaは、`build`コマンドを通じて支払い検証鍵からCardanoウォレットアドレスを生成するために使用できます。Bursaは、`info`を使用してアドレスをパースし、その構成要素を表示することもできます。

> **BursaはすべてのCIP-0019アドレスタイプをサポートしています:**
> - ベースアドレス (支払い + ステーク認証情報)
> - エンタープライズアドレス (支払いのみ)
> - ポインタアドレス (支払い + ステーKupoインタ)
> - 報酬アドレス (ステークのみ)
> - Byron/ブートストラップアドレス (レガシー)

<a id="address-build"></a>

### アドレスの作成
アドレスコマンドで指定できるネットワーク値は `mainnet`、`preprod`、`preview`、`musashi`、`dijkstra` です。これらのAPIリクエスト（`POST /api/script/create`、`POST /api/script/address`、`POST /api/address/build`）では `testnet` を使用できず、指定するとHTTP 400のバリデーションエラーになります。
- ベースアドレス (支払い + ステーク認証情報)
```
./bursa address build --payment-key payment.vkey --stake-key stake.vkey --network mainnet
```

- エンタープライズアドレス (支払いのみ)
エンタープライズアドレスには支払い認証情報のみが含まれ、ステーク認証情報は含まれません。
ステーキング委任のないシンプルな支払いに役立ちます。

```
./bursa address build --payment-key payment.vkey --network mainnet --type enterprise
```

- 報酬アドレス (ステークのみ)
```
./bursa address build --stake-key stake.vkey --network mainnet --type reward
```

> **検証鍵の入力:** `--payment-key` には支払い検証鍵に対応する `cardano-cli` 検証鍵エンベロープファイルを、`--stake-key` にはステーク検証鍵に対応する `cardano-cli` 検証鍵エンベロープファイルを指定します。コマンドは裸のbech32/hex鍵値や別の役割のエンベロープを受け付けません。

<a id="address-info"></a>

#### アドレス情報
`address info`コマンドを使用してCardanoアドレスに関する情報を表示できます。
認証情報はbech32形式とhex形式の両方で表示されます。

- ベースアドレスの例:
```
./bursa address info addr1qx2fxv2umyhttkxyxp8x0dlpdt3k6cwng5pxj3jhsydzer...
  ```

- ステークアドレスの例:
```
./bursa address info stake1uy9ggsc9qls4pu46g9...
```

***

その他のBursaコマンドを探索

> **Bursaコマンドカテゴリ**
> 1. [wallet](../003-commands) &nbsp; - Cardanoウォレットの管理に必要なウォレットおよびファイルを生成するコマンド
> 2. [api](../003-commands)  &emsp;&nbsp;&nbsp; - APIを実行するコマンド
> 3. [kes-agent](../003-commands#kes-agent) &emsp;&nbsp;&nbsp; - KESエージェントを実行するコマンド
> 4. [cert](../004-cert-commands)   &emsp;&nbsp; - 各種Cardano証明書を生成するコマンド
> 5. [hash](../005-hash-commands)  &nbsp;&nbsp;&nbsp; - Cardanoで使用される暗号ハッシュを生成するコマンド
> 6. [script](../006-script-commands) &nbsp;&nbsp; - マルチシグネチャ操作用のコマンド
> 7. [address](#address) - Cardanoアドレスを操作するコマンド
> 8. [key](../008-key-commands)  &emsp;&nbsp;&nbsp; - ニーモニックから個別の鍵を導出するコマンド
> 9. [tx](../003-commands#tx) - オフライントランザクション操作
> 10. [sign](../003-commands#sign) - CIP-8/CIP-30メッセージの署名と検証
> 11. [signer](../003-commands#signer) - リモート署名サービス

***


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
