---
title: Dingo の API とアーカイブサービス
description: アプリケーション用の Dingo API と Dingo のアーカイブ通信に用いる Bark を設定します。
---

<a id="application-apis"></a>

## アプリケーション API

Dingo は、アプリケーションクライアント向けに Blockfrost 互換 REST、Mesh/Rosetta REST、UTxO RPC、Kupo 互換 REST インターフェイスを提供します。これらには、クエリ用の過去のトランザクションデータを保存する `storageMode: api` が必要です。各リスナーは `plugins.api` で設定し、ポートを `0` にすると無効になります。

| インターフェイス | プロトコル | 既定のポート |
| --- | --- | ---: |
| Blockfrost 互換 API | HTTP/REST | `3000` |
| Mesh (Rosetta) | HTTP/REST | `8080` |
| UTxO RPC | Connect/gRPC and HTTP | `9090` |
| Kupo 互換 API | HTTP/REST | 既定値は `port: 0`（無効）、組み込みプロバイダーの例は `1442` |

Kupo は組み込みプロバイダーを使用します。`storageMode: api` と 0 以外のプロバイダーポートを設定して有効にします。次に例を示します。

```yaml
storageMode: api
plugins:
  api:
    kupo:
      provider: builtin
      config:
        port: 1442
```

`--kupo-provider=builtin` オプションは、コマンドラインから組み込みプロバイダーを選択します。YAML のポートキーは `plugins.api.kupo.config.port`、対応する環境変数は `DINGO_PLUGINS_API_KUPO_CONFIG_PORT` です。プロバイダーは、ノードの通常の起動と停止のライフサイクルに従います。

たとえば、`dingo.yaml` で組み込みの Blockfrost と UTxO RPC プロバイダーを有効にします。

```yaml
storageMode: api
plugins:
  api:
    blockfrost:
      provider: builtin
      config:
        port: 3000
        host: 127.0.0.1
        maxConcurrentMutations: 4
        maxConcurrentMutationsPerClient: 1
        maxConcurrentPoolLists: 4
        maxConcurrentPoolListsPerClient: 1
    utxorpc:
      provider: builtin
      config:
        port: 9090
        host: "127.0.0.1"
```

<a id="blockfrost-mutation-requests"></a>

### Blockfrost の変更リクエスト

組み込みの Blockfrost プロバイダーは、既定では `127.0.0.1` で待ち受けます。`plugins.api.blockfrost.config.host` を明示的に空にした場合にのみ、ルートの `bindAddr` を継承します。別のインターフェイスで公開するには、ホストを明示的に設定します。

変更リクエストは認証なしで受け付けます。これらの値は組み込みの既定値ではありません。`0` または省略すると、対応する制限を無効にして無制限にします。正の値を設定すると、`maxConcurrentMutations` はサーバー全体、`maxConcurrentMutationsPerClient` はリモートクライアントごとの変更リクエスト数を制限します。`maxConcurrentMutations` が正の値の場合、`maxConcurrentMutationsPerClient` はその値以下にしてください。サーバー全体の制限が `0` または省略されていても、クライアント単位の制限には正の値を設定できます。

次の 3 つのルートに変更リクエストの受け入れ制限を適用します。

| ルート | 認証と受け入れ制限の動作 |
| --- | --- |
| `POST /api/v0/tx/submit` | 認証なしで利用でき、変更リクエストの受け入れ枠を消費します。 |
| `POST /api/v0/utils/txs/evaluate` | 認証なしで利用でき、変更リクエストの受け入れ枠を消費します。 |
| `POST /api/v0/utils/txs/evaluate/utxos` | 認証なしで利用でき、変更リクエストの受け入れ枠を消費します。 |

有効にした制限の範囲内でのみ、Dingo はリクエストを受け入れます。リクエスト本文を読み取る前に有効な制限の空きを確認し、明示的に有効にした制限が枯渇している場合は `Retry-After: 1` を含む HTTP `429` を返します。両方の値を `0` または省略した場合、Dingo は変更リクエストの受け入れ制限を適用しません。

Blockfrost の pool-list ルートには、変更リクエストとは別に任意の受け入れ制限を設定できます。`maxConcurrentPoolLists` はサーバー全体、`maxConcurrentPoolListsPerClient` はリモートクライアントごとの pool-list リクエスト数を制限します。これらの制限は `GET /api/v0/pools` と `GET /api/v0/pools/retiring` の両方に適用されます。設定した制限が枯渇すると、Dingo は `Retry-After: 1` を含む HTTP `429` を返します。各値を `0` または省略すると、対応する pool-list 制限を無効にします。

外部からの変更アクセスを意図的に公開する場合は、ネットワーク層のアクセス制御を設定してください。意図しない公開を避けるため、既定のループバックホストを維持してください。

### API リクエストサイズの制限

Dingo は、各 API のリクエスト本文またはメッセージに既定のサイズ制限を適用します。設定キー、既定値、制限を超えたときの動作は次のとおりです。

| API | 設定キー | 既定値 | 制限超過時の動作 |
| --- | --- | ---: | --- |
| Blockfrost | `plugins.api.blockfrost.config.maxRequestBodyBytes` | `128 MiB` | HTTP `413` を返します。 |
| Mesh | `plugins.api.mesh.config.maxRequestBodyBytes` | `16 MiB` | HTTP リクエストをデコードする前に拒否します。 |
| Ogmios | `plugins.api.ogmios.config.maxRequestBytes` | `32 MiB` | HTTP は `413` を返し、WebSocket は超過したメッセージを拒否して接続を閉じます。 |
| UTxO RPC | `plugins.api.utxorpc.config.maxRequestBody` | `8 MiB` | Connect/gRPC は `ResourceExhausted` または `RESOURCE_EXHAUSTED` を返します。 |
| Kupo | `plugins.api.kupo.config.maxRequestBodyBytes` | `4 MiB` | HTTP リクエストを拒否します。 |
| Bark | `barkMaxRequestBytes`、`--bark-max-request-bytes`、`DINGO_BARK_MAX_REQUEST_BYTES` | `16 MiB` | Connect は `ResourceExhausted` または `RESOURCE_EXHAUSTED` を返します。 |

`0` を設定すると、該当する制限が無制限になります。負の値は無効であり、Dingo はその設定での起動またはプロバイダー登録を拒否します。HTTP、WebSocket、Connect/gRPC はそれぞれ異なる方法で超過を通知するため、クライアントは使用するトランスポートごとのエラー処理を実装する必要があります。完全な表については、v0.98.0 の設定リファレンスと、リリースに対応する [`dingo.yaml.example`](https://raw.githubusercontent.com/blinklabs-io/dingo/v0.98.0/dingo.yaml.example) を参照してください。プロバイダーのオプションはバージョンによって変わるため、設定ファイルは対応するリリースと組み合わせて使用してください。

### Ogmios v7 の ledger state

Ogmios v7 は、チェーンポイントで保持した ledger state と、その状態に対するクエリを提供します。

| 操作 | JSON-RPC メソッドまたはクエリパス | 利用できるトランスポート |
| --- | --- | --- |
| ledger state の取得 | `acquireLedgerState` | WebSocket のみ。HTTP からは利用できません。 |
| ledger state の解放 | `releaseLedgerState` | WebSocket のみ。HTTP からは利用できません。 |
| tip のクエリ | `queryLedgerState/tip` | Ogmios |
| epoch のクエリ | `queryLedgerState/epoch` | Ogmios |
| era の開始位置のクエリ | `queryLedgerState/eraStart` | Ogmios |
| era の概要のクエリ | `queryLedgerState/eraSummaries` | Ogmios |

`acquireLedgerState` は指定したチェーンポイント、または取得時点の tip で ledger state を保持します。保持中の `queryLedgerState` は、その取得済み状態に対して一貫した `tip`、`epoch`、`eraStart`、`eraSummaries` を返します。保持状態がない場合、各クエリはチェーンの現在の tip で一時的に状態を取得してから回答します。不要になった保持状態は `releaseLedgerState` で解放します。

Ogmios は ledger state の取得またはクエリに失敗した場合、次のエラーコードを返します。

| エラーコード | 動作 |
| --- | --- |
| `2000` | ledger state の取得に失敗しました。 |
| `2002` | 要求された era の情報を利用できません。 |
| `2003` | 取得済みのチェーンポイントの有効期限が切れました。 |

#### Ogmios WebSocket キューの制限

Ogmios は、mini-protocol ごとの WebSocket リクエストキューに任意の上限を設定できます。`plugins.api.ogmios.config.maxQueuedRequests` はキュー内のリクエスト数、`plugins.api.ogmios.config.maxQueuedBytes` はキュー内の合計バイト数を制限します。どちらも未設定または `0` の場合は無制限です。負の値は無効です。

いずれかの上限を超えると、Ogmios はキューを待機させずに WebSocket 接続をステータス `1008`（Policy Violation）で閉じます。`maxQueuedBytes` はキューが空の場合、最初の 1 件には適用しません。そのため、空のキューは 1 件のリクエストを受け入れますが、既存の `maxRequestBytes` によるメッセージサイズ制限は引き続き適用されます。

### Midnight の `GetUtxoEvents` ハッシュカーソル

`GetUtxoEvents` で `start_position.block_hash` に空でないハッシュを指定すると、Dingo はイベントの読み取りに使用した canonical なスナップショットを基準に、そのハッシュを検証します。Dingo にブロックハッシュを解決する機能がない場合、Dingo がハッシュを解決できない場合、ハッシュが canonical ではない場合、ハッシュがロールバックで置き換わったブロックを示す場合、またはハッシュが示すブロック番号とカーソルのブロック番号が一致しない場合、Dingo は `FailedPrecondition` を返します。

ロールバックまたはブロック置換の後にこのエラーを受け取ったクライアントは、より前のカーソルから再開するか、`start_position.block_hash` を省略して再試行する必要があります。

<a id="secure-api-access"></a>

## API アクセスの保護

共有 API バインドアドレスは、Kupo を含む選択された API プロバイダーに適用されます。組み込みの UTxO RPC プロバイダーは、`host` を設定しない場合、共有 API バインドアドレスではなく `127.0.0.1` で待ち受けます。リモートアクセスを許可するには `plugins.api.utxorpc.config.host` を明示的に設定してください。`api.tls` と `api.auth` は共有の既定値を定義します。各プロバイダーは、自身の `plugins.api.<name>.config` ブロックでどちらのポリシーも上書きできます。プロバイダー固有の TLS 設定は共有の TLS 既定値より優先されます。共有 API 認証は既定では無効です。組み込みの Blockfrost の変更ポリシーは独立しており、変更ルートは認証なしで利用できます。変更リクエストの受け入れ制限は、これらの Blockfrost 変更ルートにのみ適用され、リスナー上のすべてのルートには適用されません。
トークン認証を有効にした場合は `Authorization: Bearer <token>` を送信します。UTxO RPC の HTTP および Connect/gRPC ルートでも Bearer トークンを使用します。

認証は、ヘルスチェックを含む、そのリスナーのすべてのルートに適用されます。プローブがトークンを送信するよう設定するか、認証情報を付加できないプローブでは TCP チェックを使用してください。Dingo は不完全な TLS 証明書と鍵の組を起動時に拒否し、トークンや鍵の内容をログに出力しません。

API リスナーをリバースプロキシや API ゲートウェイの背後に配置することもできます。TLS の終端とリクエスト認証を行う場所を 1 つに定め、その構成に合わせて Dingo のリスナーポリシーを設定してください。

<a id="bark-archive-traffic"></a>

## Bark のアーカイブ通信

Bark は、アプリケーション API とは独立した Dingo 間のアーカイブプロトコルです。アーカイブノードは、署名付き URL に対応するオブジェクトストレージから過去のブロックを配信できます。履歴の有効期限切れを利用するノードは、古いローカルブロックファイルの期限が切れた後、Bark アーカイブを代替の取得先として使用できます。[ブートストラップとデータ保守](/ja/guides/dingo/007-bootstrap-and-data-maintenance/)を参照してください。

通常のアーカイブ通信には、Bark の組み込み認証はありません。信頼できるネットワーク内で使用してください。通常のアーカイブ通信は LifecycleService とは独立しています。

<a id="bark-lifecycleservice"></a>

### Bark LifecycleService

Bark は、ノードのライフサイクル操作用にリモートの `LifecycleService` を任意で公開できます。このサービスは既定では無効です。`barkLifecycleEnabled: true`、`--bark-lifecycle-enabled`、`DINGO_BARK_LIFECYCLE_ENABLED=true` のいずれかで有効にします。

ノードを起動する前に、次の項目を設定します。

- `--bark-port` または `DINGO_BARK_PORT` で `barkPort` を 0 以外のポートに設定します。
- `barkHost` が空の場合はループバックにバインドします。別のインターフェイスで公開するには、`barkHost`、`--bark-host`、`DINGO_BARK_HOST` のいずれかを設定します。

すべての LifecycleService RPC は認証なしで利用でき、クライアント証明書やオペレーター許可リストは必要ありません。`GetStatus` は読み取り専用です。`Stop` は正常な停止を要求し、`Restart` は正常な停止に続く再起動を要求します。Unix 以外のプラットフォームでは `Restart` はサポートされません。

リモートの `Stop` と `Restart` は、要求期限を過ぎても durable storage の close が完了するまで処理を継続します。`Restart` は停止処理が完全に完了してから再起動します。スーパーバイザーは、設定した `shutdownTimeout` に durable store の close に要する時間を加えた猶予を許可してください。Dingo は close 中の進捗と期限超過をログに記録します。close を強制的に放棄する必要がある場合は、`SIGKILL` でプロセスを割り込みます。

LifecycleService は平文 HTTP で利用できます。外部に公開する場合は、ネットワーク層のアクセス制御で保護してください。

Bark が署名付きブロックダウンロード URL を受け入れるのは、正規化された HTTPS オリジンが、設定済みの正規化された HTTPS オリジンまたは明示的に許可されたダウンロードオリジンと一致する場合のみです。正規化されたオリジンには、スキーム、小文字化したホスト、有効なポートが含まれます。リダイレクト先にも同じポリシーを適用します。既定の `barkBlockDownloadAllowPrivateAddresses` は `false` であり、名前解決後のアドレスがプライベートまたは特殊用途のブロックダウンロード先は拒否されます。ブロックダウンロード先に限りこれらのアドレスを許可するには、`barkBlockDownloadAllowPrivateAddresses` を `true` にするか、`--bark-block-download-allow-private-addresses` または `DINGO_BARK_BLOCK_DOWNLOAD_ALLOW_PRIVATE_ADDRESSES=true` を使用します。このオプションを有効にしても、設定されたオリジン許可リスト、HTTPS の要件、リダイレクトの検証は維持されます。ブロックダウンロードリクエストでは、Bark は環境の HTTP プロキシ設定や呼び出し元が提供するダイヤラーを使用しません。これらの規則はブロックダウンロードにのみ適用され、別途設定された Bark RPC クライアントが引き続きアーカイブ RPC 呼び出しを処理します。


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
