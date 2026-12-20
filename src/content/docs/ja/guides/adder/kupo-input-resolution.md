---
title: "KupoまたはBlockfrostでトランザクション入力を解決する"
description: "KupoまたはBlockfrost互換APIによる入力解決を設定し、Adderのフィルターで消費された出力を照合できるようにします。"
---

トランザクションの入力には、消費する出力のアドレス、アセット、ポリシーではなく、出力参照が含まれます。AdderはKupoまたはBlockfrost互換APIへ問い合わせ、その出力を各トランザクションイベントの`resolvedInputs`に追加できます。

Cardanoのアドレス、アセット、ポリシーフィルターは、次の両方を検査します。

| イベントフィールド | 内容 | 一般的な照合対象 |
| --- | --- | --- |
| `outputs` | トランザクションが新しく作成した出力 | 受信者またはchangeアドレス |
| `resolvedInputs` | トランザクションが消費した以前の出力 | 送信者または消費されたアセット |

入力解決は任意です。プロバイダーを設定しなくてもChainSyncはトランザクションイベントを出力しますが、消費された出力にしか現れないアドレスは照合できません。mempool入力は同じポーリングで別のトランザクションが作成した出力を解決でき、古いオンチェーン出力にはKupoを使用します。

## Kupoを準備する

Adderと同じCardanoネットワークに同期したKupoを使用します。Adderが解決する可能性のあるすべての出力をKupoのmatchパターンで保持します。完全なインデックスにはKupoの`*`パターンを使用します。監視する送信者の出力が必ず含まれる場合に限り、より狭いパターンを使用できます。

Adderは`http`または`https`のKupoエンドポイントを受け付けます。Kupoを同じホストで実行する場合はループバックエンドポイントを使用します。次の設定を`adder.yaml`として保存します。

```yaml
input: chainsync
kupo_url: http://127.0.0.1:1442

plugins:
  input:
    chainsync:
      network: mainnet
```

トップレベルの`kupo_url`は、Kupoをサポートする入力のフォールバックです。入力ごとに設定する場合は、`plugins.input.chainsync.kupo-url`または`plugins.input.mempool.kupo-url`を使用します。共有エンドポイントは環境変数でも設定できます。

```sh
export KUPO_URL=http://127.0.0.1:1442
```

## Blockfrost互換プロバイダーを設定する

ChainSyncではKupoまたはBlockfrost互換プロバイダーのどちらか一方を使用できます。Blockfrostには`--input-chainsync-blockfrost-url`または`plugins.input.chainsync.blockfrost-url`を設定します。URLは`/api/v0`で終わり、認証情報、クエリ、フラグメントを含めることはできません。HTTPSを使用し、HTTPはテスト用のリテラルのループバックアドレスに限ります。グローバルな`KUPO_URL`でKupoが選択される場合は、ChainSyncの`kupo-url`を`""`に設定してBlockfrostを選択します。

## 送信者アドレスを照合する

トランザクションが消費するUTxOの支払いアドレスまたはステークアドレスを`SENDER_ADDRESS`に設定します。入力解決が機能したことを明確に確認するには、同じアドレスに新しい出力を作成しないトランザクションを選択します。

```sh
export SENDER_ADDRESS=addr1q...

adder \
  --config adder.yaml \
  --filter-type input.transaction \
  --filter-address "$SENDER_ADDRESS"
```

トランザクションの到着時に、Adderは選択したプロバイダーへ各参照出力を問い合わせます。Adderは入力順序を維持し、要求したすべての出力を含むプロバイダーのデータだけを受け付けます。解決された出力の1つが`SENDER_ADDRESS`を使用していれば、トランザクションの新しい出力にそのアドレスがなくてもフィルターは一致します。

プロバイダーが利用できない場合、ノードより遅れている場合、または参照出力を返さない場合、Adderはプロバイダーのデータを利用できないものとして扱います。ルックアップに失敗した場合やデータが不完全な場合、ChainSyncは解決済み入力なしでトランザクションイベントを出力します。無効なphase-2トランザクションではAdderは解決を実行しません。mempool入力は正常に解決した他の入力を保持する場合があります。フィルターを変更する前に、プロバイダーの同期状態とmatchパターンを確認してください。

ChainSyncが解決済み入力なしで出力したトランザクションは、プロバイダーが復旧しても再試行されません。mempoolに残っているトランザクションも、後のポーリングで再処理されません。完全性が必要な場合は、プロバイダーの同期後に影響を受けたソースデータを再生してください。

---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
