---
title: Dingo v0.104.1 設定リファレンス
description: Dingo v0.104.1 に対応する完全な設定リファレンスとサンプル。
---
このページは Dingo v0.104.1 の設定を対象とします。説明、既定値、環境変数、コマンドラインフラグ、プロバイダー設定、デプロイ構成を含む完全なフィールドリファレンスは、リリースに対応する [`dingo.yaml.example` ファイル](https://raw.githubusercontent.com/blinklabs-io/dingo/v0.104.1/dingo.yaml.example)にあります。同じファイルは [Dingo v0.104.1 のソース](https://github.com/blinklabs-io/dingo/blob/v0.104.1/dingo.yaml.example)にも含まれます。

サンプルでは設定値がすべてコメントアウトされています。Dingo の組み込みの既定値を使用するには、そのままにしてください。既定値を変更する項目だけコメントを解除します。利用可能なフィールドや動作は変わる場合があるため、リリースに対応するサンプルを確認せずに別の Dingo リリースの設定ファイルをコピーしないでください。

<a id="configuration-precedence"></a>

## 設定の優先順位

設定の優先順位は、コマンドライン、環境変数、YAML ファイル、組み込みの既定値の順です。CLI フラグと環境変数の名前は、サンプルの各フィールドとともに記載されています。主要な実行時の選択については、[ノード設定とストレージモード](/ja/guides/dingo/005-node-configuration/)を参照してください。

<a id="cardano-node-configuration"></a>

### Cardano ノード設定

Cardano ノード設定ファイル（YAML または JSON）に記載する項目です。Dingo 固有の CLI フラグや環境変数ではありません。

| 設定 | Cardano ノード設定キー | CLI フラグ | 環境変数 | 既定値、検証、動作 |
| --- | --- | --- | --- | --- |
| トランザクション送信ロジックのバージョン | `TxSubmissionLogicVersion`（従来） / `Configuration.Network.TxSubmissionLogic`（エンベロープ） | — | — | 省略すると `TxSubmissionLogicV1` を使用します。従来の `TxSubmissionLogicVersion` には `TxSubmissionLogicV1` または `TxSubmissionLogicV2` を指定できます。エンベロープの `Configuration.Network.TxSubmissionLogic` には、文字列の `V1` または `V2` オブジェクトを値に持つマッピングを指定します。組み込みの Musashi 設定は `TxSubmissionLogicV2` を使用します。不明な値は設定の読み込み時に拒否します。 |

Dingo は、Cardano ノード設定に従来のフラット形式と cardano-node の Version 2〜5 エンベロープ形式の両方を受け付けます。エンベロープ形式では、トップレベルに整数の `Version`（`2`〜`5`）を置き、`Configuration` の下に設定を配置します。

```json
{
  "Version": 5,
  "Configuration": {
    "Protocol": {
      "ByronGenesisFile": "byron-genesis.json",
      "ShelleyGenesisFile": "shelley-genesis.json",
      "ShelleyGenesisHash": "<hash>",
      "DijkstraGenesisFile": "dijkstra-genesis.json",
      "DijkstraGenesisHash": "<hash>"
    },
    "Consensus": {
      "ConsensusMode": "GenesisMode"
    },
    "Network": {
      "TxSubmissionLogic": "V1",
      "PeerSharing": false,
      "DeadlineTargetNumberOfRootPeers": 7,
      "DeadlineTargetNumberOfKnownPeers": 80,
      "DeadlineTargetNumberOfEstablishedPeers": 30,
      "DeadlineTargetNumberOfActivePeers": 15
    }
  }
}
```

Dingo は各セクションの設定を既存の Cardano ノード設定フィールドに反映します。`Protocol` はジェネシスファイル、ハッシュ、チェックポイントなどのプロトコル設定、`Testing` はテスト用ジェネシス設定とハードフォークのエポック設定、`Consensus` はコンセンサスモード、`Network` はトランザクション送信ロジック、ピア共有、ピア数の目標を指定します。エンベロープのネットワーク設定では、次のキーを既存のキーに対応付けます。

- `DeadlineTargetNumberOfRootPeers` → `TargetNumberOfRootPeers`
- `DeadlineTargetNumberOfKnownPeers` → `TargetNumberOfKnownPeers`
- `DeadlineTargetNumberOfEstablishedPeers` → `TargetNumberOfEstablishedPeers`
- `DeadlineTargetNumberOfActivePeers` → `TargetNumberOfActivePeers`

Version 2〜5 のエンベロープには、`2`〜`5` の整数値を持つ `Version` とオブジェクトの `Configuration` が必要です。`Protocol`、`Testing`、`Consensus`、`Network` を指定する場合、それぞれをオブジェクトにします。Dingo は `Version` または `Configuration` の欠落や形式不正、`2`〜`5` 以外のバージョン、対応セクションのオブジェクト以外の値を拒否します。Dingo はルート、`Configuration`、セクション内の重複キーを拒否し、別のキーで同じ設定フィールドを指定する衝突も拒否します。`TxSubmissionLogicVersion` と `Configuration.Network.TxSubmissionLogic` は同じ設定に対応するため、両方を指定すると重複または競合する設定として拒否します。従来のフラット形式は引き続き使用できます。`Configuration.Network.TxSubmissionLogic` には文字列 `V1`、または `V2` オブジェクトを含むマッピングを指定できます。`V2` オブジェクト内の設定項目は Dingo では解析しません。Version 5 では、`Configuration.Protocol` に空でない文字列の `DijkstraGenesisFile` と `DijkstraGenesisHash` の両方が必要です。`Protocol` にこの 2 つのキーがどちらもない場合に限り、両方を `Configuration.Testing` から読み取りますが、両方の値は引き続き必須です。Version 2〜4 では従来の動作を維持し、Dijkstra ジェネシス設定は任意で、指定する場合は `Testing` に置きます。cardano-node 11.3.0 の Version 4 と 12.0.0 の Version 5 の出荷済み mainnet 設定を読み込めます。

<a id="dingo-native-networking"></a>

### Dingo 固有の TxSubmission 設定

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値、検証、動作 |
| --- | --- | --- | --- | --- |
| ピアごとの TxSubmission オファー受信上限 | `txSubmissionMaxPerSecond` | `--tx-submission-max-per-second` | `DINGO_TX_SUBMISSION_MAX_PER_SECOND` | 各ピアから受信する TxSubmission オファーの受け入れ数を毎秒制限します。値を省略すると既定値の `100` を使用します。`0` を設定すると制限を無効にします。負の値は設定検証で拒否します。 |

<a id="configuration-areas"></a>

## 設定分野

| 分野 | 主な設定 | 用途 |
| --- | --- | --- |
| ネットワークとパス | `network`, `networkMagic`, `cardanoConfig`, `topology`, `databasePath`, `socketPath`, `socketMode` | Cardano ネットワークを選択し、ノード、トポロジー、データの各ファイルの場所を指定します。 |
| リスナーと診断 | `bindAddr`, `privateBindAddr`, `relayPort`, `privatePort`, `metricsBindAddr`, `metricsAuthToken`, `metricsPort`, `healthPort`, `debugPort`, `debugBindAddr`, `trustedNtCIdleTimeout`, `debugMutexProfileFraction`, `debugBlockProfileRate`, `tracing`, `tracingEndpoint`, `tracingServiceName`, `tracingSampleRatio`, `tracingAlwaysSamplePools`, `localStateQueryViewMaxLifetime` | ノードとプライベートリスナー、メトリクス、ヘルスプローブ、プロファイリング、トレーシング、LocalStateQuery スナップショットの有効期間を設定します。 |
| ログと TLS | `logging`, `tlsCertFilePath`, `tlsKeyFilePath`, `api.tls` | ログ出力を選択し、対応する API または Bark リスナーを保護します。 |
| ストレージと API | `storageMode`, `plugins.storage`, `plugins.mempool`, `plugins.api`, `corsAllowedOrigins` | 保存する履歴、ストレージプロバイダー、トランザクションの順序、アプリケーション API を選択します。 |
| コンセンサスとプラグインの選択 | `plugins.consensus` | ノードで使用するコンセンサスプロバイダーを選択します。 |
| プラグインストア | `pluginStore`, `pluginStore.trust` | 外部プラグインの保存先、ロック、署名の信頼、開発用プロバイダーを設定します。 |
| ブートストラップと同期 | `mithril`, `mithril.signer`, `mithril.downloadMaxBytes`, `mithril.windowChunks`, `mithril.downloadWorkers`, `mithril.server`, `mithril.server.aggregator`, `genesisBootstrap`, `genesisBootstrap.corroborationPeers`, `genesisBootstrap.controlGroups`, `genesisBootstrap.chainSyncJumping`, `intersectTip`, `immutableDbPath`, `chainsync`, `validateHistorical`, `strictUtxoValidation` | スナップショットまたはジェネシスからのブートストラップ、同期、過去のデータの検証、Mithril 署名者を設定します。 |
| ピア管理 | `targetNumberOfKnownPeers`, `targetNumberOfEstablishedPeers`, `targetNumberOfActivePeers`, `targetNumberOfRootPeers`, `activePeersTopologyQuota`, `activePeersGossipQuota`, `activePeersLedgerQuota`, `inboundWarmTarget`, `inboundHotQuota`, `inboundMinTenure`, `inboundHotScoreThreshold`, `inboundPruneAfter`, `inboundDuplexOnlyForHot`, `inboundCooldown`, `txSubmissionMaxPerSecond` | ピア数の目標、取得元ごとの割り当て、着信ピアのポリシー、ピアごとの TxSubmission オファー受信上限を設定します。 |
| ブロック生成と台帳ルール | `blockProducer`, `shelley*`, `forge*`, `validateForgedBlock`, `minPoolMargin`, `pledgeLeverage*`, `fullPotRewards*`, `delegatorInactivity*`, `ledgerApplyRowBatchingEnabled`, `ledgerPrefetchAheadEnabled`, `ledgerValidateAheadEnabled`, `ledgerUtxoBlockCacheSize`, `ledgerUtxoMemTableSize` | ブロック生成鍵、安全性のしきい値、オプションの台帳動作、ライブ UTxO セットの Badger ストレージを設定します。 |
| アーカイブとデータベースのライフサイクル | `bark*`, `historyExpiry`, `databaseLifecycle` | アーカイブデータの配信や取得、ローカル履歴の期限切れ、スナップショットの管理を設定します。 |
| 任意のインデックスと診断 | `midnight`, `midnight.authTokenPolicyId`, `midnight.authTokenAssetName`, `tokenRegistry`, `tokenRegistry.manifestUrl`, `tokenRegistry.trustedManifestKey`, `tokenRegistry.allowRollback`, `koiosParity`, `cache`, `skipRewardLiveStakeBackfillCheck` | 任意のインデックス作成、認証付きレジストリ更新、パリティ診断、キャッシュ、起動時検証を設定します。 |

`targetNumberOfKnownPeers` は、cold、warm、hot の合計ピア数に対する目標です。合計が目標を超えると、Dingo は cold ピアだけを削除し、warm ピアと hot ピアは削除しません。

<a id="plugin-store"></a>

### プラグインストア

外部プラグインは `dingo plugin install` でインストールし、`plugins.lock` で実行するリリースを固定します。署名検証には既定で Sigstore の公開信頼ルートを使用します。`pluginStore.trust.identities` を YAML で指定すると、発行者と証明書の subject パターンで信頼する署名者を変更できます。

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と検証、動作 |
| --- | --- | --- | --- | --- |
| プラグインストアのディレクトリ | `pluginStore.dir` | `--plugin-dir` | `DINGO_PLUGIN_STORE_DIR` | 既定値は `.dingo-plugins` です。インストールしたプラグインを `<dir>/<name>/<digest>/` に保存します。 |
| プラグインロックファイル | `pluginStore.lockFile` | `--plugin-lock-file` | `DINGO_PLUGIN_STORE_LOCK_FILE` | 既定値は `<dir>/plugins.lock` です。インストールしたプラグインのリポジトリ、バージョン、プラットフォーム、署名済みインデックスのダイジェスト、実行ファイルと `manifest.json` の SHA-256、許可した権限を記録します。 |
| 開発用プラグインの許可 | `pluginStore.allowDev` | `--plugin-allow-dev` | `DINGO_PLUGIN_STORE_ALLOW_DEV` | 既定値は `false` です。`true` にすると、署名検証やロックを使わない `file://` プロバイダーと、ロックされていない手動設定の `command` / `permissions` を使用できます。開発用途に限り使用します。 |
| Sigstore 信頼ルート | `pluginStore.trust.trustedRoot` | `--plugin-trusted-root` | `DINGO_PLUGIN_STORE_TRUSTED_ROOT` | 既定では TUF 経由で public-good の信頼ルートを取得します。ローカルの `trusted_root.json` を指定すると、オフラインで署名を検証できます。空の既定値ではネットワークアクセスが必要です。 |
| 信頼する署名者 | `pluginStore.trust.identities` | YAML のみ | — | 既定では Blink Labs のリリースワークフローを信頼します。YAML では `issuer` と、証明書の subject 全体に一致する `subject` パターンを指定します。 |

ノードは各プラグインの実行ファイルをロックファイルからのみ解決します。起動時にロックエントリ、`<dir>/<name>/<digest>/` の通常ファイル、実行ファイルと `manifest.json` のハッシュ、ディレクトリの所有者と書き込み権限を検証します。ロックがない、読み取れない、認識できない、ファイルが見つからない、シンボリックリンクがある、ハッシュが一致しない、または安全なパス要件を満たさない場合、Dingo はプラグインを実行せず起動を拒否します。

`file://` プロバイダーと、ロックにない `command` / `permissions` の手動設定は、`pluginStore.allowDev` が `true` の場合に限り使用できます。`file://` プロバイダーはローカル実行ファイルをインストール、署名検証、ロックなしで実行し、起動時に警告を記録します。

### リスナーと診断

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| プライベートリスナーのポート | `privatePort` | — | — | 既定値は `0` です。`0` は NtC TCP リスナーを無効にしますが、Unix ソケットは引き続き使用できます。TCP アクセスには 0 以外のポートを設定します。 |
| リレーリスナーのポート | `relayPort` | — | — | Dingo は設定した値をリレーリスナーと発信接続の送信元ポートに使用します。接続マネージャーはこのポートから発信接続を開始するため、リモートピアはその接続を双方向接続として再利用でき、重複する発信接続を減らせます。 |

<a id="consensus-provider"></a>

### コンセンサスプロバイダー

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| コンセンサスプロバイダー | `plugins.consensus.provider` | `--consensus` | `DINGO_PLUGINS_CONSENSUS_PROVIDER` | 既定値は `praos` です。ヘッダー検証、チェーン比較、リーダースケジューリングに使用するコンセンサスプロバイダーを選択します。`tachys` は Babbage または Conway から始まる対応ネットワーク構成で使用できます。Dingo は `genesisBootstrap`、Mithril ブートストラップ、Leios モード、Dijkstra の開始または移行設定、Shelley ジェネシス設定の欠落、Shelley から Babbage までのハードフォークエポックのいずれかの非ゼロ値、`activeSlotsCoeff` の `1/1` 以外の値を拒否します。 |

Dingo は、選択したプロバイダーのデータベース識別子をデータディレクトリに記録します。保存された識別子が選択したプロバイダーと異なる場合は起動を拒否します。Praos が既定のプロバイダーです。既存の Praos データベースとの互換性を保つため、識別子のない空でないデータベースは、選択した識別子が `praos/v1` の場合に受け入れられ、検証が成功すると Dingo はその識別子を記録します。それ以外の識別子を選択した場合、識別子のない空でないデータベースは拒否されます。Praos の識別子を持つデータベースで `tachys` を選択した場合も起動を拒否します。空のデータベースは、チェーンデータをインポートする前に、選択したプロバイダーの識別子を記録して使用できます。

<a id="mempool-capacity"></a>

### メモリプール容量

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| メモリプール容量 | `plugins.mempool.config.capacity` | — | — | バイト単位で指定します。設定を省略すると、標準モードまたは Praos では `1 MiB` を使用します。`runMode: leios` またはネットワークが Musashi（名前または network magic）の場合、現在の委員会が Leios quorum に到達可能なら `25 MiB`、到達不可能または判定不能なら `1 MiB` を使用します。この既定値は `serve` の Musashi にも適用します。Dingo は状態に応じてこの既定値を動的に更新します。`plugins.mempool.config.capacity` を明示した場合は既定値を上書きし、委員会の状態によって変更されません。 |

<a id="ledger-processing"></a>

### 台帳処理

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| 台帳行の一括処理 | `ledgerApplyRowBatchingEnabled` | `--ledger-apply-row-batching-enabled` | `DINGO_LEDGER_APPLY_ROW_BATCHING_ENABLED` | `false`（無効）。core ストレージモードでは、対象となる未検証のブロック差分に複数行の一括処理を適用します。`serve` と `dingo load` にこの設定を渡します。API モードは既に一括処理を使用します。コンセンサスには影響しません。 |
| 台帳の先行読み取り | `ledgerPrefetchAheadEnabled` | `--ledger-prefetch-ahead-enabled` | `DINGO_LEDGER_PREFETCH_AHEAD_ENABLED` | `true`（有効）。検証済みブロックでは、現在のブロックの適用中に、読み取り専用トランザクションから次のブロックの入力 UTxO を先行読み取りします。無効にすると先行検証も無効になります。コンセンサスには影響しません。 |
| 台帳の先行検証 | `ledgerValidateAheadEnabled` | `--ledger-validate-ahead-enabled` | `DINGO_LEDGER_VALIDATE_AHEAD_ENABLED` | `true`（有効）。検証済みブロックのウィットネス署名を、ブロック適用で使用する前に検証します。`ledgerPrefetchAheadEnabled` が必要であり、先行読み取りを無効にすると先行検証も無効になります。コンセンサスには影響しません。 |
| ライブ UTxO セットの Badger ブロックキャッシュサイズ | `ledgerUtxoBlockCacheSize` | `--ledger-utxo-block-cache-size` | `DINGO_LEDGER_UTXO_BLOCK_CACHE_SIZE` | 単位は bytes です。既定値は `0` で、Badger の既定値 `256 MiB` を使用します。負数は設定検証で拒否します。 |
| ライブ UTxO セットの Badger memtable サイズ | `ledgerUtxoMemTableSize` | `--ledger-utxo-mem-table-size` | `DINGO_LEDGER_UTXO_MEM_TABLE_SIZE` | 単位は bytes です。既定値は `0` で、Badger の既定値 `64 MiB` を使用します。負数は拒否します。`0` 以外の値は `6,990,507` bytes 以上でなければなりません。 |
| Blockfetch の低水位開始 | `blockfetchLowWatermarkEnabled` | `--blockfetch-low-watermark-enabled` | `DINGO_BLOCKFETCH_LOW_WATERMARK_ENABLED` | `false`（無効）。ヘッダーがピアの先端から遠いときに有効にすると、4 つのヘッダー範囲がキューに入るのを待たず、1 つが入った時点で blockfetch を開始します。ヘッダーキューの容量は変わらず、コンセンサスにも影響しません。 |

`ledgerUtxoBlockCacheSize` と `ledgerUtxoMemTableSize` は、ライブ UTxO セットの Badger ストレージ専用です。`plugins.storage.blob.config.blockCacheSize` と `plugins.storage.blob.config.memTableSize` で設定する別のストレージキャッシュには適用しません。

<a id="metrics-listener"></a>

### メトリクスリスナー

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| メトリクスのバインドアドレス | `metricsBindAddr` | `--metrics-bind-addr` | `DINGO_METRICS_BIND_ADDR` | `127.0.0.1`。`bindAddr` とは独立しており、既定ではループバックです。スクレーパーがコンテナまたはホストの外で動作する場合は、ワイルドカードまたはリモートから到達できるアドレスを明示的に設定します。 |
| メトリクスの認証トークン | `metricsAuthToken` | — | `DINGO_METRICS_AUTH_TOKEN` | 既定では空です。プロセス引数が他のユーザーに見える可能性があるため、CLI フラグはありません。Dingo は設定値を認証に使用せず、効果を持ちません。 |
| メトリクスポート | `metricsPort` | `--metrics-port` | — | 既定値は `12798` です。`0` にすると Prometheus リスナーが無効になります。 |
| リーダースケジュールエンドポイント | `leaderScheduleEndpoint` | `--leader-schedule-endpoint` | `DINGO_LEADER_SCHEDULE_ENDPOINT` | 既定値は `false` です。この設定を有効にすると、メトリクス HTTP リスナーに `GET /leader/schedule` を登録します。 |

`leaderScheduleEndpoint` を有効にすると、`GET /leader/schedule` はローカルのブロックプロデューサープールに保存されたリーダースケジュールを `{"schedules":[...]}` 形式で返します。`epoch` を省略すると現在の台帳エポックを使用し、`?epoch=N` で特定のエポックを選択できます。設定が無効な場合、Dingo はルートを登録しないため、リクエストは HTTP `404` になります。Dingo は形式不正または複数の `epoch` パラメーターに HTTP `400`、利用できない実行時またはライフサイクルのソースに HTTP `503`、選択したエポックに保存済みスケジュールがない場合に HTTP `404`、ストレージエラーに HTTP `500` を返します。

ノードと Mithril のメトリクスエンドポイントは認証なしでアクセスできます。

<a id="debug-pprof-sampling"></a>

### pprof サンプリング

`debugPort` が `0` 以外の場合に、次の設定で pprof のミューテックスプロファイルとブロックプロファイルのサンプリングを有効にします。`debugPort` が `0` の場合、サンプリング値を設定しても適用しません。

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と検証 |
| --- | --- | --- | --- | --- |
| ミューテックスプロファイルのサンプリング割合 | `debugMutexProfileFraction` | `--debug-mutex-profile-fraction` | `DINGO_DEBUG_MUTEX_PROFILE_FRACTION` | `0`（無効）。競合するミューテックスイベントを平均して 1 件に 1/N の割合でサンプリングします。 |
| ブロックプロファイルのサンプリングレート | `debugBlockProfileRate` | `--debug-block-profile-rate` | `DINGO_DEBUG_BLOCK_PROFILE_RATE` | `0`（無効）。ブロックに費やしたナノ秒数 N ごとに 1 件をサンプリングします。`1` はすべてのイベントを記録します。 |

<a id="tracing"></a>

### トレーシング

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| トレースコレクターのエンドポイント | `tracingEndpoint` | `--tracing-endpoint` | `DINGO_TRACING_ENDPOINT` | 既定では空です。OTLP HTTP コレクターの URL を設定するとトレーシングが有効になります。空の場合は `tracing` 設定で有効化を制御し、標準の `OTEL_EXPORTER_OTLP_*` 環境変数で送信先を選択します。 |
| トレースのサービス名 | `tracingServiceName` | `--tracing-service-name` | `DINGO_TRACING_SERVICE_NAME` | 明示した `tracingServiceName` を優先し、未設定時は `OTEL_SERVICE_NAME`、それも未設定時は `dingo` を使用します。エクスポートするテレメトリーのサービス名を設定します。 |
| トレースのサンプリング率 | `tracingSampleRatio` | `--tracing-sample-ratio` | `DINGO_TRACING_SAMPLE_RATIO` | 既定値は `1` です。`0` 以上 `1` 以下に設定します。範囲外の値は設定検証で拒否されます。 |
| 常時サンプリングするステークプール | `tracingAlwaysSamplePools` | `--tracing-always-sample-pools` | `DINGO_TRACING_ALWAYS_SAMPLE_POOLS` | 既定値は空のリストです。ステークプール ID を Bech32 または 56 文字の 16 進数鍵ハッシュで指定します。大文字の Bech32 も使用できます。Dingo は指定したプールのブロックを `tracingSampleRatio` に関係なくサンプリングします。 |
| OpenTelemetry サービス名 | — | — | `OTEL_SERVICE_NAME` | OpenTelemetry の標準サービス名環境変数です。`tracingServiceName` を設定しない場合に参照します。 |
| OpenTelemetry リソース属性 | — | — | `OTEL_RESOURCE_ATTRIBUTES` | Dingo はリソース属性を、エクスポートするトレース、ログ、メトリクスに適用します。解析できない属性は警告として報告し、ノードを起動します。 |
| OpenTelemetry ログエクスポーター | — | — | `OTEL_LOGS_EXPORTER` | 未設定または `none` の場合、OTLP ログエクスポートを無効にします。Dingo は無効なエクスポーター設定を警告し、標準出力ログを維持してノードを起動します。 |
| OpenTelemetry メトリクスエクスポーター | — | — | `OTEL_METRICS_EXPORTER` | 未設定または `none` の場合、OTLP メトリクスエクスポートを無効にします。Dingo は無効なエクスポーター設定を警告し、ノードを起動します。OTLP エクスポートの設定は Prometheus の `/metrics` エンドポイントに影響しません。 |

<a id="unix-socket-modes"></a>

### Unix ソケットの権限

管理対象のパス名 Unix ソケットは、プロセスの umask に関係なく既定で所有者だけがアクセスできる `0600` で作成します。値は 8 進数の Unix パーミッションモードで指定し、Unix では他のユーザーによる書き込みを許可する値を拒否します。Unix のソケットの親ディレクトリは現在のユーザーまたは root が所有している必要があります。グループまたは他のユーザーが書き込める親ディレクトリは、sticky bit を設定している場合に限り許可します。sticky bit のない書き込み可能な親ディレクトリは拒否します。拒否された場合は `chmod +t` で sticky bit を設定するか、グループまたは他のユーザーの書き込み権限を削除します。

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と検証 |
| --- | --- | --- | --- | --- |
| ノード間クライアントソケットのモード | `socketMode` | `--socket-mode` | `CARDANO_SOCKET_MODE` | `0600`。8 進数で指定します。グループ共有が必要な場合は、要件に合うモードを明示します。 |
| DMQ ソケットのモード | `dmq.socketMode` | `--dmq-socket-mode` | `DINGO_DMQ_SOCKET_MODE` | `0600`。8 進数で指定します。 |

<a id="dmq-configuration"></a>

### DMQ の設定

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値 | 検証と動作 |
| --- | --- | --- | --- | --- | --- |
| 有効化 | `dmq.enabled` | `--dmq-enabled` | `DINGO_DMQ_ENABLED` | `false` | 真偽値です。`false` はこの設定を無効にします。 |
| トピック | `dmq.topic` | `--dmq-topic` | `DINGO_DMQ_TOPIC` | `mithril` | 有効な場合、値は `mithril` である必要があります。それ以外は無効です。 |
| ネットワークマジック | `dmq.networkMagic` | `--dmq-network-magic` | `DINGO_DMQ_NETWORK_MAGIC` | 未設定の場合、トピックと Cardano ネットワークから導出します。 | 省略すると、トピックと Cardano ネットワークから値を導出します。明示した値は導出した値に優先します。ネットワークにそのトピックの既定値がない場合に設定してください。 |
| ソケットパス | `dmq.socketPath` | `--dmq-socket-path` | `DINGO_DMQ_SOCKET_PATH` | `dingo-dmq.socket` | 有効な場合、空ではなく、Cardano の `socketPath` とは異なる値が必要です。 |
| メッセージの TTL | `dmq.messageTtl` | `--dmq-message-ttl` | `DINGO_DMQ_MESSAGE_TTL` | `1800` 秒 | 有効な場合、`9223372036` 秒以下の正の値が必要です。 |
| プールメッセージの最小間隔 | `dmq.minPoolMessageInterval` | `--dmq-min-pool-message-interval` | `DINGO_DMQ_MIN_POOL_MESSAGE_INTERVAL` | `60` 秒 | `0` はペーシングを無効にします。正の整数は同じプールからの通知の最小間隔を秒単位で指定します。Dingo は `9223372036` 秒を超える値を拒否します。 |
| メモリプールの最大サイズ | `dmq.maxMempoolSize` | `--dmq-max-mempool-size` | `DINGO_DMQ_MAX_MEMPOOL_SIZE` | `128` MB | 有効な場合、`8796093022207` MB 以下の正の値が必要です。 |
| N2N ピアポート | `dmq.n2nPort` | `--dmq-n2n-port` | `DINGO_DMQ_N2N_PORT` | `0` | `0` は N2N ポートを無効にします。0 以外の値を設定し、かつ `dmq.maxPeers` が 0 以外の場合、DMQ のノード間リスナーとピア管理を有効にします。 |
| IPv4 ピアリスナーのアドレス | `dmq.listenAddress` | `--dmq-listen-address` | `DINGO_DMQ_LISTEN_ADDRESS` | `0.0.0.0` | `dmq.n2nPort` が 0 以外で、このフィールドを設定する場合は、IPv4 リテラルが必要です。 |
| IPv6 ピアリスナーのアドレス | `dmq.listenIpv6Address` | `--dmq-listen-ipv6-address` | `DINGO_DMQ_LISTEN_IPV6_ADDRESS` | `::` | `dmq.n2nPort` が 0 以外で、このフィールドを設定する場合は、IPv6 リテラルが必要です。 |
| DMQ ピアトポロジーファイル | `dmq.topologyFile` | `--dmq-topology-file` | `DINGO_DMQ_TOPOLOGY_FILE` | 未設定 | 設定する場合、パスには `..` による移動を含めず、既存の通常ファイルを指定します。DMQ ソケットを開く前に読み込み、検証します。 |
| DMQ ピアの最小数 | `dmq.minPeers` | `--dmq-min-peers` | `DINGO_DMQ_MIN_PEERS` | `3` | `dmq.minPeers <= dmq.maxPeers` が必要です。これは接続を確立する発信ピアの最小数であり、着信接続はこの数を満たすものとして数えません。`0` は必要な発信ピア数を 0 にします。 |
| DMQ ピアの最大数 | `dmq.maxPeers` | `--dmq-max-peers` | `DINGO_DMQ_MAX_PEERS` | `10` | `dmq.minPeers <= dmq.maxPeers` が必要です。発信接続と着信接続を合わせた最大接続数を指定します。着信接続用の枠は、`dmq.minPeers` とローカルルートの合計 `valency` の大きい方を発信接続用に予約した残りから導出します。`minPeers` も `0` の場合、`0` はピアを許可しません。 |

DMQ の起動時に、これら 6 つのピア設定を検証します。`dmq.n2nPort: 0` の場合はリスナーアドレスの検証を省略します。0 以外の場合、各リスナーアドレスは対応する IP バージョンである必要があります。DMQ スタックは `maxPeers` から、`minPeers` とローカルルートの合計 `valency` の大きい方を発信接続用に予約し、残りを着信接続の上限として内部的に導出します。この上限は Dingo の YAML キー、CLI フラグ、環境変数として公開されていません。導出した枠を使い切ると、DMQ スタックはハンドシェイク前に着信接続を拒否します。設定したトポロジーファイルはピアマネージャーに接続先を提供し、ピアマネージャーはまず `localRoots`、次に `publicRoots` の順に発信接続を試みます。有効なトピックでは、トピックの DNS SRV プレフィックスを使って台帳から検出したリレーピアも接続を試みます。

`dmq.topologyFile` を設定した場合、DMQ ソケットを開く前に次のトポロジールールを適用します。

- ファイルは `10 MiB` 以下の JSON オブジェクトである必要があります。不正な JSON、JSON の `null`、大文字と小文字だけが異なるオブジェクトキーは拒否されます。
- `localRoots` または `publicRoots` の各アクセスポイントには、空でないホストと `1` から `65535` のポートが必要です。ホストの前後の空白と IPv6 の角括弧は除去されます。
- ルートには `valency` を使用します。省略した場合は別名として `hotValency` を使用でき、両方がある場合は `valency` が優先されます。`warmValency` の既定値は `valency` であり、それ以上である必要があります。valency はアクセスポイント数を超えてもかまいません。
- 異なるホストとポートの組を 1 回ずつ数えます。ホスト名は大文字と小文字や末尾のドットを区別せず、名前解決せずに IP リテラルを正規化します。
- `bootstrapPeers` または `peerSnapshotFile` に値がある場合は警告し、両フィールドを無視します。`useLedgerAfterSlot` も無視します。

ファイルの読み込み後に異なるピアの数をログに記録し、ピアが 1 つもない場合は警告します。不正なトポロジーの場合、DMQ ソケットを開く前に起動に失敗します。

<a id="trusted-ntc-idle-timeout"></a>

### 信頼されたローカル NtC のアイドルタイムアウト

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値 | 検証と動作 |
| --- | --- | --- | --- | --- | --- |
| 信頼されたローカル NtC のアイドルタイムアウト | `trustedNtCIdleTimeout` | `--trusted-ntc-idle-timeout` | `DINGO_TRUSTED_NTC_IDLE_TIMEOUT` | `0`（無効） | `0` はアイドル時間の制限を無効にします。正の期間を設定すると、Dingo は信頼されたローカル NtC 接続のアイドル時間をその期間までに制限します。Dingo は負の値を設定検証で拒否します。 |

<a id="immutabledb-source"></a>

### ImmutableDB の取得元

`immutableDbPath` と `dingo load` の位置引数には、ローカルディレクトリまたはリモート URL を指定できます。リモート取得元には `https://` が必要です。`http://` はループバックホストでのみ使用でき、それ以外の HTTP は拒否されます。HTTPS では、最初の URL、すべてのリダイレクト、各接続時の DNS 解決について、プライベートまたは特殊用途の接続先を拒否します。リモートインポートでは環境の HTTP プロキシ設定を無視します。リモートのルートは `tip.json` と、番号付きの `.chunk`、`.primary`、`.secondary` の 3 ファイル組を提供します。不一致または不完全な公開チャンクデータは拒否されます。要求したチャンク範囲から、転送バイト数、キャッシュとステージング、空き領域の予約、並行処理の合計上限を導出します。上限を超えるか空き領域が不足すると、エラーを報告してインポートに失敗し、ステージングファイルを削除します。リモートインポートで、コピー済み immutable ブロックが台帳適用済みの先端を越えた後に信頼済み再実行または処理が失敗した場合、元のエラーを返す前に未適用ブロックをその先端まで巻き戻します。このため、ステージングの後処理だけが行われて未適用の immutable ブロックが台帳の先端より先に残ることはありません。ストレージバックエンドが巻き戻しを拒否した場合は、元のエラーと巻き戻しエラーの両方を返し、次のロード前にデータベースの復旧が必要になります。取得元、チャンク、整合性の要件はブートストラップとデータ保守ガイドを参照してください。

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と検証 |
| --- | --- | --- | --- | --- |
| 過去ブロックの検証 | `validateHistorical` | `--validate-historical` | `CARDANO_VALIDATE_HISTORICAL` | `false` にしても、信頼済みリプレイまたは Mithril 認証済み履歴以外のピア由来の過去ブロックでは、ブロックエンベロープと運用証明書カウンターの検証を省略しません。完全な過去トランザクション検証だけを無効にします。 |
| 台帳状態のインポート対応範囲 | — | — | — | 現在の台帳時代が `Conway` 以降の場合、または `Babbage` のスナップショットが保留中のプロトコルパラメーター更新、保留中の即時報酬、保留中のジェネシス委任を含まず、`Conway` より前の内容を読み取れ、ノード設定が利用可能な場合は記録されたジェネシス委任先が `Shelley` ジェネシスと一致するときに、台帳状態をインポートできます。Dingo は条件を満たさない pre-Conway 状態を、部分的な書き込みを行う前に `ErrPreConwaySnapshotUnsupported` を返して拒否します。新規 Mithril ブートストラップで拒否された状態をリプレイする手順は、ブートストラップとデータ保守ガイドを参照してください。 |

<a id="genesis-bootstrap-corroboration"></a>

### Genesis ブートストラップの裏付け確認

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| 裏付け確認用ピア | `genesisBootstrap.corroborationPeers` | `--genesis-bootstrap-corroboration-peers` | `DINGO_GENESIS_BOOTSTRAP_CORROBORATION_PEERS` | 既定値は `0` です。裏付け確認ゲートは既定で無効です。必要な場合は、正の値を明示的に設定して有効にします。 |
| Genesis の control group | `genesisBootstrap.controlGroups` | — | — | ネットワーク固有の control group は暗黙には提供されません。固定の control group のセットが必要な場合は、このフィールドを明示的に設定します。 |
| Genesis ChainSync Jumping | `genesisBootstrap.chainSyncJumping` | `--genesis-csj` | `DINGO_GENESIS_CSJ` | `true`（有効）。Genesis のチェーン選択中に、識別された発信ホットピア 1 つがヘッダーをストリームし、他の発信ホットピアは `MsgFindIntersect` でそのチェーンを確認します。Genesis 選択が有効な場合に適用されます。 |

Musashi では、Cardano ノード設定の `ConsensusMode: PraosMode` が Genesis チェーン選択を無効にします。`genesisBootstrap` が有効で、交差ポイントなしに起点から起動した場合も同じです。この場合、Dingo は Genesis の密度、裏付け確認、patience による選択を適用せず、Cardano の設定に従います。

<a id="utxorpc-provider"></a>

### UTxO RPC プロバイダー

別のホストまたはインターフェイスから UTxO RPC にアクセスするには、ホストを明示的に設定します。

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| ホスト | `plugins.api.utxorpc.config.host` | — | — | 既定値は `127.0.0.1` です。リモートアクセスには、ホストを明示的に設定する必要があります。 |

<a id="blockfrost-provider"></a>

### Blockfrost プロバイダー

組み込みの Blockfrost プロバイダーは、既定でループバックで待ち受けます。読み取り専用 API リクエストには Blockfrost の変更操作の受け入れ制限は適用されません。Dingo は API リクエストに認証を要求しません。

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と検証 |
| --- | --- | --- | --- | --- |
| ホスト | `plugins.api.blockfrost.config.host` | — | — | 既定値は `127.0.0.1` です。明示的に空にするとルートの `bindAddr` を使用します。別のインターフェイスで公開するにはホストを設定します。 |
| 認証トークン | `plugins.api.blockfrost.config.authToken` | — | — | 既定では空です。設定しても従来互換のため受け付けますが、Dingo は認証に使用せず、効果を持ちません。トランザクションの送信と評価に必要ありません。 |
| 変更操作全体の同時実行数 | `plugins.api.blockfrost.config.maxConcurrentMutations` | — | — | `0`（未設定も同じ）は無制限です。正の値を設定すると、プロバイダー全体のトランザクション送信と評価の同時実行数に上限を設けます。 |
| クライアントごとの変更操作の同時実行数 | `plugins.api.blockfrost.config.maxConcurrentMutationsPerClient` | — | — | `0`（未設定も同じ）は無制限です。正の値を設定すると、1 つのリモートアドレスからの処理に上限を設けます。プロバイダー全体の上限が `0` でも、この上限だけを有効にできます。全体の上限が正の場合は、その値以下である必要があります。 |
| pool-list 全体の同時実行数 | `plugins.api.blockfrost.config.maxConcurrentPoolLists` | — | — | `0`（未設定も同じ）は無制限です。正の値を設定すると、pool-list リクエスト全体に上限を設けます。 |
| クライアントごとの pool-list 同時実行数 | `plugins.api.blockfrost.config.maxConcurrentPoolListsPerClient` | — | — | `0`（未設定も同じ）は無制限です。正の値を設定すると、1 つのリモートアドレスからの pool-list リクエストに上限を設けます。プロバイダー全体の上限が `0` でも、この上限だけを有効にできます。全体の上限が正の場合は、その値以下である必要があります。 |

変更操作には認証は必要ありません。Dingo は本文を読む前に、設定した変更操作の上限を適用します。設定した上限を使い切った場合だけ、本文を読まずに `Retry-After: 1` を含む HTTP `429` を返します。上限を設定していない場合、変更操作の受け入れ制限はありません。

pool-list の受け入れ制限は、active pool を返す `GET /api/v0/pools` と retiring pool を返す `GET /api/v0/pools/retiring` に適用します。設定した pool-list 上限のいずれかを使い切ると、Dingo は本文を読まずに `Retry-After: 1` を含む HTTP `429` を返します。上限を設定していない場合、pool-list の受け入れ制限はありません。

<a id="shared-outbound-http-user-agent"></a>

### 共有アウトバウンド HTTP ユーザーエージェント

共有アウトバウンド HTTP ユーザーエージェントは環境変数で設定します。YAML キーや CLI フラグはありません。

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| 共有 HTTP ユーザーエージェント | — | — | `DINGO_HTTP_USER_AGENT` | 既定値は `dingo/<version> (<GOOS>/<GOARCH>)` です。環境変数に有効な値を設定すると、その値を使用します。無効な値は無視します。オフチェーンメタデータとトークンレジストリのコンポーネント固有の `userAgent` 設定が優先されます。 |

<a id="localstatequery-snapshot-lifetime"></a>

### LocalStateQuery スナップショットの有効期間

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値 | 検証と動作 |
| --- | --- | --- | --- | --- | --- |
| 取得した台帳スナップショットの最大有効期間 | `localStateQueryViewMaxLifetime` | `--local-state-query-view-max-lifetime` | `DINGO_LOCAL_STATE_QUERY_VIEW_MAX_LIFETIME` | `5m` | `5m` などの正の期間文字列を指定します。不正な値、0、負の値は起動時または設定検証で拒否されます。有効期間を過ぎると、保持中のスナップショットを閉じます。次のクエリは取得済みのポイントで再度開き、そのスナップショットから回答します。先端を取得した場合は、取得時の先端を使用します。ロールバックまたは保持期間によるプルーニングで取得済みのポイントが削除された場合は、再度開けないため接続を閉じます。 |

<a id="mithril-synchronization-and-backend"></a>

### Mithril の同期とバックエンド

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| 自動管理の Mithril 同期 | `mithril.enabled` | `--mithril-enabled` | `DINGO_MITHRIL_ENABLED` | `false`（無効）。core ストレージでの `serve` では、認証済み Mithril v2 の先端から同期でき、自動管理の Mithril 同期が失敗すると Ouroboros 同期に切り替えます。単発の `dingo mithril sync` コマンドは、この設定に関係なく使用できます。 |
| Immutable チャンクの一括処理数 | `mithril.batchChunks` | `--mithril-batch-chunks` | `DINGO_MITHRIL_BATCH_CHUNKS` | ノード管理の Mithril 同期では `1` 以上が必要です。 |
| Immutable チャンクの保持数 | `mithril.windowChunks` | `--mithril-window-chunks` | `DINGO_MITHRIL_WINDOW_CHUNKS` | 既定値は `64` で、`0` も `64` を選択します。ノード管理の Mithril 同期、`dingo mithril sync` の追いつき処理、台帳状態の再インポートで、インポートした出力のチェーンバイトを復元する際にディスク上に保持する Immutable チャンクファイル数を制限します。 |
| Immutable チャンクの同時ダウンロード数 | `mithril.downloadWorkers` | `--mithril-download-workers` | `DINGO_MITHRIL_DOWNLOAD_WORKERS` | 既定値は `16` です。ノード管理の Mithril 同期、`dingo mithril sync` の追いつき処理、台帳状態の再インポートで同時にダウンロードする Immutable チャンク数を設定します。`1` 以上が必要です。 |
| Mithril のチェック間隔 | `mithril.checkInterval` | `--mithril-check-interval` | `DINGO_MITHRIL_CHECK_INTERVAL` | ノード管理の Mithril 同期では正の期間が必要です。 |
| Mithril の再試行バックオフ | `mithril.retryBackoff` | `--mithril-retry-backoff` | `DINGO_MITHRIL_RETRY_BACKOFF` | ノード管理の Mithril 同期では正の期間が必要です。 |
| Mithril アーティファクトのバックエンド | `mithril.backend` | `--mithril-backend` | `DINGO_MITHRIL_BACKEND` | `v2`（空の場合も `v2`）。`v1` と v1 CLI パスは拒否されます。v2 は増分 Cardano データベースアーティファクトを使用し、ブートストラップ時に検証済みの付属台帳状態と immutable ダイジェストを要求します。v2 アーティファクトの配置を正とします。 |
| Mithril の固定ダイジェスト | `mithril.pinnedDigest` | `--mithril-pinned-digest` | `DINGO_MITHRIL_PINNED_DIGEST` | 既定では空です。新規ブートストラップで設定する場合は、v2 Cardano データベースアーティファクトを識別する値が必要です。v1 スナップショットの固定値やダイジェストは拒否されます。 |
| ロード後の Mithril チャンククリーンアップ | `mithril.cleanupAfterLoad` | `--mithril-cleanup-after-load` | `DINGO_MITHRIL_CLEANUP` | `true`（有効）。Dingo はブロックを blob ストアに永続的にコミットした後、抽出済み ImmutableDB チャンクのうち、保持する再開アンカーより前のチャンクを削除します。同期が中断すると、Dingo は内部の `mithril_immutable_retired_below` マーカーを使い、削除済みチャンクを再取得せずに保持された境界から再開します。このマーカーは内部の再開専用で、設定変更には使用しません。 |

`mithril.enabled` が `true` でノード管理の Mithril 同期を使用する場合、Dingo は起動時に `mithril.batchChunks` が `1` 以上、`mithril.windowChunks` が `mithril.batchChunks` 以上、`mithril.downloadWorkers` が `1` 以上であることを検証します。また、`mithril.checkInterval` と `mithril.retryBackoff` には正の期間が必要です。履歴期限切れ（`historyExpiry.enabled: true`）と IndexerDB を使用する API ストレージは併用できず、この組み合わせは起動時に拒否されます。

<a id="mithril-signer-configuration"></a>

### Mithril 署名者

`mithril.signer` は `dingo serve` で起動する署名者サービスを設定します。単発コマンドでは起動しません。

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| 署名者サービスの有効化 | `mithril.signer.enabled` | `--mithril-signer-enabled` | `DINGO_MITHRIL_SIGNER_ENABLED` | `false`（無効）。`true` にすると、`dingo serve` が署名者サービスを起動します。`true` では `kesKey`、`operationalCert`、`coldVkey`、`stmKey` も必要です。 |
| 署名者の KES 鍵 | `mithril.signer.kesKey` | `--mithril-signer-kes-key` | `DINGO_MITHRIL_SIGNER_KES_KEY` | 既定では空です。KES 署名鍵ファイルを指定します。通常ファイルで、`databasePath` の外部に置く必要があります。 |
| 署名者の運用証明書 | `mithril.signer.operationalCert` | `--mithril-signer-operational-cert` | `DINGO_MITHRIL_SIGNER_OPERATIONAL_CERT` | 既定では空です。運用証明書ファイルを指定します。通常ファイルで、`databasePath` の外部に置く必要があります。 |
| 署名者の cold 検証鍵 | `mithril.signer.coldVkey` | `--mithril-signer-cold-vkey` | `DINGO_MITHRIL_SIGNER_COLD_VKEY` | 既定では空です。cold 検証鍵ファイルを指定します。通常ファイルで、`databasePath` の外部に置く必要があります。 |
| 署名者の STM 鍵 | `mithril.signer.stmKey` | `--mithril-signer-stm-key` | `DINGO_MITHRIL_SIGNER_STM_KEY` | 既定では空です。STM 鍵のパスを指定します。最初の起動時に Dingo が作成するため、アグリゲーターに登録された公開鍵を維持できるよう、このファイルを保持してください。`databasePath` の外部に置く必要があります。 |
| 署名者のアグリゲーターエンドポイント | `mithril.signer.aggregatorEndpoint` | `--mithril-signer-aggregator-endpoint` | `DINGO_MITHRIL_SIGNER_AGGREGATOR_ENDPOINT` | 既定では空です。署名者が登録と署名送信に使用する、参照 Mithril アグリゲーター API の URL を指定します。空の場合は `mithril.aggregatorUrl`、次にネットワークの既定値へフォールバックします。 |

ブロック生成も有効な場合、`kesKey` と `operationalCert` はいずれかのブロックプロデューサープールの `shelleyKesKey` と `shelleyOperationalCertificate` に一致する必要があります。URL に userinfo、query、fragment は使用できません。HTTPS を使用し、HTTP を使用する場合だけ `mithril.allowInsecureHttp` を有効にします。

<a id="mithril-download-limit"></a>

### Mithril のダウンロード制限

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| Mithril オブジェクトごとの圧縮サイズ上限 | `mithril.downloadMaxBytes` | `--mithril-download-max-bytes` | `DINGO_MITHRIL_DOWNLOAD_MAX_BYTES` | `0` は組み込みのオブジェクト別圧縮サイズ上限を使用します。正の値を設定すると、すべてのダウンロードオブジェクトでその上限を使用します。負の値は起動時または設定検証で拒否されます。 |

`mithril.downloadMaxBytes` が `0` の場合、次の組み込み圧縮サイズ上限を使用します。

| Mithril オブジェクト | 組み込み上限 |
| --- | --- |
| v2 immutable アーカイブ | `1 GiB` |
| v2 ダイジェスト一覧 | `256 MiB` |
| v2 付属データ | `64 GiB` |

<a id="mithril-artifact-server"></a>

### Mithril アーティファクトサーバー

`mithril.server` は `dingo mithril snapshot create` と `dingo mithril serve` を制御します。スナップショットアーティファクトの読み取りは公開されます。アグリゲーターの署名者登録と登録締め切りは認証なしでアクセスできます。アーティファクトサーバーの TLS は任意です。スナップショットのダウンロード場所に現れる公開オリジンを `mithril.server.publicBaseUrl` に設定します。

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| アーティファクトサーバーのポート | `mithril.server.port` | `--mithril-server-port` | `DINGO_MITHRIL_SERVER_PORT` | `8081`。`dingo mithril serve` はこのポートとルートの `bindAddr` で待ち受けます。 |
| スナップショットの公開オリジン | `mithril.server.publicBaseUrl` | `--mithril-server-public-base-url` | `DINGO_MITHRIL_SERVER_PUBLIC_BASE_URL` | `dingo mithril serve` で必須です。認証情報、パス、クエリ、フラグメントを含まない絶対 HTTP または HTTPS オリジンを指定します。パスは空または `/` にできます。 |
| アーティファクトストア | `mithril.server.artifactStore` | `--mithril-server-artifact-store` | `DINGO_MITHRIL_SERVER_ARTIFACT_STORE` | 空です。ファイルシステムのディレクトリ、`s3://bucket/prefix/`、`gcs://bucket/prefix/` を指定します。S3 または GCS の空でないオブジェクトプレフィックスは `/` で終わる必要があります。後者 2 つには `dingo_extra_plugins` を有効にしたビルドが必要です。 |
| リダイレクト先の基底 URL | `mithril.server.redirectBaseUrl` | `--mithril-server-redirect-base-url` | `DINGO_MITHRIL_SERVER_REDIRECT_BASE_URL` | 空です。設定すると、アーカイブリクエストはオブジェクトをストリーム配信せず、この URL にオブジェクトキーを加えた場所へリダイレクトします。リモートオブジェクトが公開読み取り可能な場合のみ使用します。 |
| スナップショットの保持数 | `mithril.server.keepSnapshots` | `--mithril-server-keep-snapshots` | `DINGO_MITHRIL_SERVER_KEEP_SNAPSHOTS` | `0` は生成したすべてのスナップショットを保持します。正の値は、最新のスナップショットをその件数だけ保持します。 |
| 付属データの署名鍵 | `mithril.server.ancillarySigningKeyFile` | `--mithril-server-ancillary-signing-key-file` | `DINGO_MITHRIL_SERVER_ANCILLARY_SIGNING_KEY_FILE` | 空です。各付属マニフェストに署名する Ed25519 Mithril JSON hex 鍵を設定します。 |
| アーティファクトサーバーの TLS | `mithril.server.tlsEnabled` | `--mithril-server-tls-enabled` | `DINGO_MITHRIL_SERVER_TLS_ENABLED` | `false`。有効な場合は共有の `tlsCertFilePath` と `tlsKeyFilePath` を使用します。 |
| アグリゲーターのエンドポイント | `mithril.server.aggregator.enabled` | `--mithril-aggregator-enabled` | `DINGO_MITHRIL_AGGREGATOR_ENABLED` | `false`。署名者登録、署名収集、スナップショット認証を有効にします。 |
| 署名者の登録エポック | `mithril.server.aggregator.epoch` | `--mithril-aggregator-epoch` | `DINGO_MITHRIL_AGGREGATOR_EPOCH` | `0` では有効なエポックを選択しません。アグリゲーターを有効にする場合は `1` 以上を設定します。ジェネシス証明書は前のエポックを使用します。 |
| STM 定足数 | `mithril.server.aggregator.k` | `--mithril-aggregator-k` | `DINGO_MITHRIL_AGGREGATOR_K` | 設定されるまでは `0` です。`m` 以下の正の定足数を指定します。 |
| STM 抽選数 | `mithril.server.aggregator.m` | `--mithril-aggregator-m` | `DINGO_MITHRIL_AGGREGATOR_M` | 設定されるまでは `0` です。アグリゲーターを有効にする場合は正の値を指定します。 |
| STM 当選確率 | `mithril.server.aggregator.phiF` | `--mithril-aggregator-phi-f` | `DINGO_MITHRIL_AGGREGATOR_PHI_F` | 設定されるまでは `0` です。`0` より大きく `1` 以下の値を指定します。 |
| アグリゲーターのジェネシス署名鍵 | `mithril.server.aggregator.genesisSigningKeyFile` | `--mithril-aggregator-genesis-signing-key-file` | `DINGO_MITHRIL_AGGREGATOR_GENESIS_SIGNING_KEY_FILE` | アグリゲーターを有効にする場合は必須です。Ed25519 Mithril JSON hex 鍵を指定します。 |
| アグリゲーターのオペレータートークン | `mithril.server.aggregator.operatorTokenFile` | `--mithril-aggregator-operator-token-file` | `DINGO_MITHRIL_AGGREGATOR_OPERATOR_TOKEN_FILE` | 既定では空です。アグリゲーターを有効にする場合も不要です。設定しても従来互換のため受け付けますが、Dingo は認証に使用せず、効果を持ちません。 |

<a id="sqlite-metadata-storage-validation"></a>

### SQLite メタデータストレージの検証

`plugins.storage.metadata.provider` が `sqlite` の場合、または省略して既定の `sqlite` が使用される場合、ルートの `databasePath` を空でない値に設定します。いずれの場合も `databasePath` が空なら起動を拒否します。

SQLite メタデータプロバイダーの設定は、汎用プラグイン環境変数 `DINGO_PLUGINS_<CAPABILITY>_CONFIG_<FIELD>` でも指定できます。

| 設定 | プロバイダーの YAML キー | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- |
| SQLite メタデータの書き込みキャッシュサイズ | `plugins.storage.metadata.config.writeCacheSizeMb` | `DINGO_PLUGINS_<CAPABILITY>_CONFIG_<FIELD>` | Core ストレージでは `128 MiB` です。API の完全なストアでは、ホストメモリの `1/16` を MiB に換算し、`256 MiB` 以上 `2048 MiB` 以下に収めた値を使用します。`datum_index` 部分プロファイルでは `256 MiB` を使用します。明示した値は既定値に優先します。Linux では物理メモリと cgroup のメモリ上限を考慮し、メモリを判定できない場合や Linux 以外では `256 MiB` を使用します。 |

<a id="sql-metadata-tls"></a>

### SQL メタデータの TLS

プロバイダーが生成する PostgreSQL 接続は、既定で `sslMode: verify-full` を使用し、サーバー証明書とホスト名を検証します。プロバイダーが生成する MySQL 接続は、`sslMode` が未設定でホストがループバック以外の場合、`tls=true` を使用します。`localhost`、`127.0.0.1`、`::1` は、このリモート TLS の自動既定値の対象外です。明示的な `dsn` がある場合はそれを優先し、プロバイダーが生成する既定値を適用しません。

MySQL のスナップショットと復元は、接続を機会的 TLS に弱めず、`tls=skip-verify` を拒否します。ライフサイクル操作で別の設定が必要な場合は、`tls=false`、`tls=true`、`tls=preferred` など、対応するモードを明示してください。

<a id="midnight-auth-token-configuration"></a>

### Midnight 認証トークンの設定

登録の認可で特定のポリシーとアセットを使用する場合は、`midnight` の下に Midnight 認証トークンのフィールドを設定します。

| 設定 | YAML キー | 既定値 | 検証と動作 |
| --- | --- | --- | --- |
| 認証トークンのポリシー ID | `midnight.authTokenPolicyId` | 空 | 56 文字ちょうどの 16 進数で、デコードすると 28 バイトになる値が必要です。 |
| 認証トークンのアセット名 | `midnight.authTokenAssetName` | 空 | 認証トークンの検証時に、設定されたポリシー ID とともに使用します。 |

両方のフィールドを設定するか、両方とも空にします。片方だけでは設定と起動時の検証に失敗します。設定した場合、認証トークンのポリシー ID とアセット名が、設定値と完全に一致する場合にのみ受け入れます。

<a id="badger-value-log-garbage-collection"></a>

### Badger 値ログのガベージコレクション

Badger プロバイダーでは、`plugins.storage.blob.config` の下にこれらの YAML キーを設定します。対応するトップレベルの CLI フラグや環境変数はありません。

`plugins.storage.blob.config.valueThreshold` の既定値は `1 MiB` です。ただし、Core モードの `sync` と Mithril 同期では `1 KiB` を使用します。明示した YAML 値は、`0` も含め、どちらのモードの既定値にも優先します。

| 設定 | プロバイダーの YAML キー | 既定値 | 検証と動作 |
| --- | --- | --- | --- |
| ブロックキャッシュのサイズ | `plugins.storage.blob.config.blockCacheSize` | Core では `0`、API では `256 MiB` | バイト数を指定します。 |
| インデックスキャッシュのサイズ | `plugins.storage.blob.config.indexCacheSize` | Core と API の両方で `0` | バイト数を指定します。 |
| 圧縮 | `plugins.storage.blob.config.compression` | Core では `false`、API では `true` | ディスク上の Badger ストレージで圧縮を有効にする場合、`blockCacheSize` に正の値を設定します。`blockCacheSize: 0` のまま圧縮を有効にすると、Dingo は設定の読み込みに失敗します。圧縮を無効にする場合、キャッシュサイズ `0` は有効です。 |
| Memtable のサイズ | `plugins.storage.blob.config.memTableSize` | ストレージモードが `core` で実行モードが `sync` の場合のみ `512 MiB`。それ以外のモードの組み合わせで、この設定を省略または `0` にした場合は `128 MiB`。 | バイト数を指定します。明示した値は組み込みの既定値に優先します。トップレベルの CLI フラグや環境変数はありません。 |
| 値ログ GC の間隔 | `plugins.storage.blob.config.gcInterval` | `5m` | 0 の間隔は既定値 `5m` を選択します。負の間隔は拒否されます。 |
| 値ログ GC の破棄率 | `plugins.storage.blob.config.gcDiscardRatio` | `0.5` | `0` より大きく `1` より小さい値が必要です。 |

Badger プロバイダーで `plugins.storage.blob.config.gc` を `true` に設定しても、一括インポートモードの `load` と `sync` では値ログ GC は無効のままです。

<a id="database-lifecycle-snapshot-pause-bound"></a>

### データベーススナップショットの停止時間上限

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値 | 検証と対象範囲 |
| --- | --- | --- | --- | --- | --- |
| スナップショットのコミット停止時間上限 | `databaseLifecycle.snapshotMaxCommitPause` | `--db-snapshot-max-commit-pause` | `DINGO_DB_LIFECYCLE_SNAPSHOT_MAX_COMMIT_PAUSE` | `30s`。`0s` は上限なし。 | 0 以上の期間を指定します。負の値は設定検証で拒否されます。正の値は、手動のオフライン、ライブ、自動エポック境界スナップショットのすべてで、コミットバリア取得後の処理時間を制限します。上限を超えるとスナップショットをキャンセルし、部分的な出力を削除し、`ErrCommitPauseExceeded` をラップしたエラーを返します。 |

<a id="database-lifecycle-snapshot-directory"></a>

### データベーススナップショットの保存先

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と検証 |
| --- | --- | --- | --- | --- |
| ローカルスナップショットディレクトリ | `databaseLifecycle.snapshotDir` | `--db-snapshot-dir` | — | 既定値は空です。自動スナップショットと Bark からのスナップショットを保存するローカルファイルシステムのディレクトリを指定します。`snapshotEnabled` を有効にする場合と、Bark の DatabaseService をマウントする場合に必要です。Unix では保存先をプロセスユーザーまたは root の所有に限定し、ディレクトリを `0700`、スナップショットファイルを `0600` にします。Windows では保護された所有者だけの ACL を使用します。ディレクトリの所有権または書き込み権限が要件を満たさない場合、起動を拒否します。 |

<a id="database-lifecycle-snapshot-cloud-destination"></a>

### データベーススナップショットのクラウド保存先

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と検証 |
| --- | --- | --- | --- | --- |
| スナップショットのクラウド保存先 | `databaseLifecycle.snapshotCloudDestination` | — | — | クラウドスナップショットの保存先を指定します。 |
| スナップショットのクラウド保存先プレフィックス | `databaseLifecycle.snapshotCloudDestinationPrefix` | — | — | その保存先で使用するオブジェクトプレフィックスを指定します。空でないプレフィックスは `/` で終わる必要があります。 |

S3 または GCS で末尾に `/` がないプレフィックスを使用して保存したオブジェクトがある場合は、移行前または移行時に `foo<16進キー>` から `foo/<16進キー>` へ名前を変更します。

複数チェーン構成では、異なるチェーンの保存先が同じバケットにあり、一方のオブジェクトプレフィックスが他方と等しいか、パスセグメント境界に沿って他方を含む場合、Dingo は設定を拒否します。単なる文字列の接頭辞が一致するだけの兄弟名は、パスセグメント境界がなければ重複とはみなしません。

<a id="database-lifecycle-snapshot-trust-key"></a>

### データベーススナップショットの信頼鍵

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と検証 |
| --- | --- | --- | --- | --- |
| スナップショット信頼鍵ファイル | `databaseLifecycle.snapshotTrustKeyFile` | `--db-snapshot-trust-key-file` | `DINGO_DB_LIFECYCLE_SNAPSHOT_TRUST_KEY_FILE` | 既定では空です。指定するファイルは 16 バイト以上 1024 バイト以下の通常ファイルで、シンボリックリンクではない必要があります。クラウドスナップショットミラーリングを有効にする場合、Dingo は受け入れ可能な信頼鍵を必要とします。 |

Unix では、ファイルは現在のユーザーの所有で、グループや他のユーザーに権限を付与していない必要があります。Windows では、所有者は現在のユーザー、またはプロセスが所属する `BUILTIN\Administrators` である必要があります。DACL に含められるのは、所有者、`Administrators`、`SYSTEM`、`Creator Owner`、`Owner Rights` のみです。`Administrators` が所有する場合は、制限されたローカル `Administrator` ACE も含められます。スナップショット認証時、および信頼鍵が必要なライフサイクル操作時に、不正なファイルを拒否します。従来のスナップショットに信頼鍵による認証がない場合、Dingo はミラーリング用の自動署名を行わず、スナップショットを拒否します。ミラーリングには、信頼鍵を使用してスナップショットを作成し直す必要があります。

信頼鍵を使用しないローカル復元では、Unix ではプライベートで信頼できるスナップショット場所が必要です。Windows では認証済みマニフェストが必要です。所有権、権限、ACL、パスを確認する運用手順については、ブートストラップとデータ保守ガイドを参照してください。

<a id="bark-remote-lifecycle-service"></a>

### Bark のリモートライフサイクルサービス

Bark のリモートライフサイクルサービスは既定で無効です。有効にすると、Bark 経由で `Stop`、`Restart`、`GetStatus` を提供します。サービスをマウントした場合の既定のアドレスは `127.0.0.1` です。別のインターフェイスで公開するには `barkHost` を設定します。

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と要件 |
| --- | --- | --- | --- | --- |
| ライフサイクルサービスの有効化 | `barkLifecycleEnabled` | `--bark-lifecycle-enabled` | `DINGO_BARK_LIFECYCLE_ENABLED` | `false`。有効にするには、0 以外の `barkPort` が必要です。`barkLifecycleOperatorCertificateFingerprints` と `barkLifecycleOperatorClientCommonNames` がともに空の場合に限り、TLS 証明書と鍵は任意です。ライフサイクルの証明書固定または共通名認可を有効にする場合は、`barkClientCaFilePath` と、共有または Bark 専用の TLS 証明書と鍵が必要です。 |
| Bark クライアント CA ファイル | `barkClientCaFilePath` | `--bark-client-ca-file-path` | `DINGO_BARK_CLIENT_CA_FILE_PATH` | 空。Bark の DatabaseService とライフサイクルサービスのクライアント証明書を検証する PEM CA バンドルを指定します。いずれかの証明書フィンガープリントまたは共通名リストを設定する場合に必要です。 |
| DatabaseService オペレーター証明書 | `barkOperatorCertificateFingerprints` | `--bark-operator-certificate-fingerprints` | `DINGO_BARK_OPERATOR_CERTIFICATE_FINGERPRINTS` | 空のリスト（既定）。DatabaseService に許可するクライアント証明書のフィンガープリントを指定します。このリストと `barkOperatorClientCommonNames` がともに空の場合、匿名アクセスを維持します。 |
| DatabaseService オペレーター共通名 | `barkOperatorClientCommonNames` | `--bark-operator-client-common-names` | `DINGO_BARK_OPERATOR_CLIENT_COMMON_NAMES` | 空のリスト（既定）。DatabaseService に許可するクライアント証明書の共通名を指定します。`barkClientCaFilePath` が検証した証明書で、subject が単一の空でない CN だけで構成され、クライアント認証の EKU を明示的に含む必要があります。 |
| ライフサイクルオペレーターの証明書 | `barkLifecycleOperatorCertificateFingerprints` | `--bark-lifecycle-operator-certificate-fingerprints` | `DINGO_BARK_LIFECYCLE_OPERATOR_CERTIFICATE_FINGERPRINTS` | 空のリスト（既定）。ライフサイクルサービスに許可するクライアント証明書のフィンガープリントを指定します。このリストと `barkLifecycleOperatorClientCommonNames` がともに空の場合、匿名アクセスを維持します。 |
| ライフサイクルオペレーターの共通名 | `barkLifecycleOperatorClientCommonNames` | `--bark-lifecycle-operator-client-common-names` | `DINGO_BARK_LIFECYCLE_OPERATOR_CLIENT_COMMON_NAMES` | 空のリスト（既定）。ライフサイクルサービスに許可するクライアント証明書の共通名を指定します。`barkClientCaFilePath` が検証した証明書で、subject が単一の空でない CN だけで構成され、クライアント認証の EKU を明示的に含む必要があります。 |
| TLS 証明書ファイル | `tlsCertFilePath` | `--tls-cert-file-path` | `TLS_CERT_FILE_PATH` | 空。Bark リスナーの共有 TLS 証明書ファイルを指定します。対応する証明書フィンガープリントまたは共通名リストを設定する場合は、`tlsKeyFilePath` とともに必要です。 |
| TLS 秘密鍵ファイル | `tlsKeyFilePath` | `--tls-key-file-path` | `TLS_KEY_FILE_PATH` | 空。Bark リスナーの共有 TLS 秘密鍵ファイルを指定します。対応する証明書フィンガープリントまたは共通名リストを設定する場合は、`tlsCertFilePath` とともに必要です。 |
| Bark 専用 TLS 証明書ファイル | `barkTlsCertFilePath` | `--bark-tls-cert-file-path` | `DINGO_BARK_TLS_CERT_FILE_PATH` | 空。Bark リスナー専用の TLS 証明書ファイルを指定します。`barkTlsKeyFilePath` と組で設定する必要があります。両方を設定すると、共有の `tlsCertFilePath` / `tlsKeyFilePath` より優先します。 |
| Bark 専用 TLS 秘密鍵ファイル | `barkTlsKeyFilePath` | `--bark-tls-key-file-path` | `DINGO_BARK_TLS_KEY_FILE_PATH` | 空。Bark リスナー専用の TLS 秘密鍵ファイルを指定します。`barkTlsCertFilePath` と組で設定する必要があります。 |
| EventService Publish のオペレーター証明書 | `barkEventPublishOperatorCertificateFingerprints` | `--bark-event-publish-operator-certificate-fingerprints` | `DINGO_BARK_EVENT_PUBLISH_OPERATOR_CERTIFICATE_FINGERPRINTS` | 空のリスト（既定）。`EventService.Publish` と `EventService.PublishBatch` に許可するクライアント証明書のフィンガープリントを指定します。このリストと `barkEventPublishOperatorClientCommonNames` がともに空の場合、匿名の公開を維持します。 |
| EventService Publish のオペレーター共通名 | `barkEventPublishOperatorClientCommonNames` | `--bark-event-publish-operator-client-common-names` | `DINGO_BARK_EVENT_PUBLISH_OPERATOR_CLIENT_COMMON_NAMES` | 空のリスト（既定）。`EventService.Publish` と `EventService.PublishBatch` に許可するクライアント証明書の共通名を指定します。`barkClientCaFilePath` が検証した証明書で、subject が単一の空でない CN だけで構成され、クライアント認証の EKU を明示的に含む必要があります。このリストと `barkEventPublishOperatorCertificateFingerprints` がともに空の場合、匿名の公開を維持します。 |
| ブロックダウンロードのプライベートまたは特殊用途アドレス | `barkBlockDownloadAllowPrivateAddresses` | `--bark-block-download-allow-private-addresses` | `DINGO_BARK_BLOCK_DOWNLOAD_ALLOW_PRIVATE_ADDRESSES` | `false`。`true` にすると、Bark のブロックダウンロード先で、名前解決後のプライベートまたは特殊用途アドレスを許可します。オリジン許可リスト、HTTPS 要件、リダイレクト検証、プロキシ無効化は維持されます。ブロックダウンロードにのみ影響し、Bark RPC 通信には影響しません。 |

各 Bark サービスは、対応する証明書フィンガープリントと共通名のリストがともに空の場合、既定で匿名アクセスを受け付けます。リストに値を設定すると、DatabaseService とライフサイクルサービスは、それぞれのリストに一致するクライアント証明書だけを受け付けます。一方のサービスのリストは、もう一方のサービスを認可しません。共通名による認可には、`barkClientCaFilePath` が検証した証明書、単一の空でない CN だけで構成された subject、クライアント認証の EKU が必要です。`EventService.Publish` と `EventService.PublishBatch` の認可には、`barkEventPublishOperatorCertificateFingerprints` または `barkEventPublishOperatorClientCommonNames` を使用します。その他の `EventService` の読み取り、購読、スキーマ呼び出しと `ArchiveService` は匿名アクセスを受け付けます。いずれかの認可リストを設定する場合は、`barkClientCaFilePath` と、完全な共有または Bark 専用の TLS 証明書と鍵を設定します。Bark 専用の `barkTlsCertFilePath` と `barkTlsKeyFilePath` は、両方を設定した場合に共有の `tlsCertFilePath` と `tlsKeyFilePath` より優先します。前提条件が不足している場合、または CA の内容が不正な場合、Dingo は起動に失敗します。フィンガープリントはクライアント証明書の DER バイト列の SHA-256 値で、大文字と小文字を区別せず、コロンを任意で使用できます。形式不正または 32 バイトに対応しない値は起動時に拒否されます。クライアント CA ファイルには、解析可能な PEM `CERTIFICATE` ブロックを少なくとも 1 つ含めます。CA だけでは証明書を認可しません。TLS なしで CA を設定しても呼び出し元を制限せず、Dingo は警告を出してその設定を無視します。`barkLifecycleEnabled` には 0 以外の `barkPort` が必要で、認可リストを有効にしない場合は TLS も任意です。DatabaseService のオペレーター認証情報は独立しており、ライフサイクルアクセスを認可しません。Bark はサーバーの証明書と秘密鍵のペア、クライアント CA バンドルをファイル変更後の新しいハンドシェイクで再読み込みし、再起動なしで反映します。PEM ファイルの書き込みが失敗または部分的な場合、Dingo は最後に正常に読み込んだ証明書、鍵、CA バンドルを保持します。`Restart` は Unix で使用でき、それ以外では未対応操作のエラーを返します。

<a id="bark-archive-lookup-budgets"></a>

### Bark アーカイブ検索の制限

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と検証 |
| --- | --- | --- | --- | --- |
| アーカイブ検索全体の毎秒上限 | `barkArchiveLookupsPerSecond` | `--bark-archive-lookups-per-second` | `DINGO_BARK_ARCHIVE_LOOKUPS_PER_SECOND` | `0`（未設定も同じ）は無制限です。正の値を設定すると、すべての匿名 `ArchiveService` 呼び出し元に適用する上限になります。Dingo は負の値を拒否します。 |
| 呼び出し元ごとのアーカイブ検索の毎秒上限 | `barkArchiveCallerLookupsPerSecond` | `--bark-archive-caller-lookups-per-second` | `DINGO_BARK_ARCHIVE_CALLER_LOOKUPS_PER_SECOND` | `0`（未設定も同じ）は無制限です。正の値を設定すると、IPv4 アドレスまたは IPv6 `/64` ごとの上限になります。Dingo は負の値を拒否します。 |

Dingo は各参照に基本検索コストを 1 件ずつ計上し、グローバル制限と呼び出し元ごとの制限の両方に適用します。高さを含む参照がバッチにある場合は、インデックスの上限を解決するための 1 回限りの追加料金 `66` ルックアップ単位をバッチ単位で計上し、各高さ参照には、解決した上限に基づく二分探索の追加プローブ分を計上します。境界解決中の古い末尾の再試行や、探索中に古い内部インデックス項目をスキップする処理にも、実行前に追加予算を確保します。予算が不足すると、対応するアーカイブまたはクラウド検索を開始する前に、`RESOURCE_EXHAUSTED` で拒否します。高さ参照を含む大きなバッチは分割してください。

<a id="file-backed-secret-and-parity-inputs"></a>

### ファイルによる秘密情報とパリティ入力

ファイル入力は、値を直接指定する代わりに使用できます。CLI、環境変数、YAML、組み込みの既定値の優先順位は前述と同じです。同じ設定元で直接指定とファイル指定の両方を設定すると拒否されます。

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| Dingo Koios パリティ API 鍵 | `koiosParity.apiKey` | 削除済み・無効: `--koios-parity-api-key` | `DINGO_KOIOS_PARITY_API_KEY` | 既定では空です。YAML とこの環境変数では、リテラルの API 鍵を引き続き使用できます。 |
| Dingo Koios パリティ API 鍵ファイル | `koiosParity.apiKeyFile` | `--koios-parity-api-key-file` | `DINGO_KOIOS_PARITY_API_KEY_FILE` | 既定では空です。CLI 入力にはこのファイル方式を使用します。ファイルを API 鍵の文字列として読み取ります。 |
| Koios パリティの strict モード | `koiosParity.strict` | `--koios-parity-strict` | `DINGO_KOIOS_PARITY_STRICT` | `false`（無効）。`true` にすると、Koios の日次 tier quota 枯渇（HTTP `429` または `Exceeded Tier Limit`）を fatal ではなく ERROR として記録し、quota がリセットされるまで ERROR スケジュールで再試行します。Dingo は sampling の `/tx_info` で発生した quota エラーも同じ扱いにし、fatal な `dingo_db_missing` には変換しません。ERROR 状態を永続化できない場合、Dingo は引き続き fatal として扱います。 |
| 汎用プラグイン設定フィールドのファイル | — | — | `DINGO_PLUGINS_<CAPABILITY>_CONFIG_<FIELD>_FILE` | `DINGO_PLUGINS_<CAPABILITY>_CONFIG_<FIELD>` の代わりに使用します。ファイルを通常の文字列として読み取り、YAML として解析しません。 |
| `koios-parity` API 鍵ファイル | — | `--api-key-file` | `KOIOS_API_KEY_FILE` | `--api-key` または `KOIOS_API_KEY` の代わりに使用します。CLI フラグは環境変数より優先されます。 |
| `koios-parity` メタデータ DSN ファイル | — | `--metadata-dsn-file` | — | `--metadata-dsn` の代わりに使用します。ファイルは接続文字列を通常のテキストで指定します。 |
| `node-parity from-genesis` Koios API 鍵ファイル | — | `--koios-api-key-file` | — | `--koios-api-key` の代わりに使用します。Koios リクエストに使用する API 鍵をファイルで指定します。 |
| `node-parity from-genesis` の境界キャプチャディレクトリ | — | `--boundary-capture-dir` | — | from-genesis の UTxO 比較で使用する、任意の境界キャプチャディレクトリを指定します。 |
| `node-parity from-genesis` の `/tx_info` バッチサイズ | — | `--koios-tx-info-batch-size` | — | 既定値は `40` です。各 `/tx_info` リクエストに含めるトランザクションハッシュ数を `1` から `999` の範囲で指定します。公開ホストはリクエスト本文が `5120` バイトを超えると拒否するため、より大きな値はそれを受け入れるホストでのみ使用します。 |
| `node-parity from-genesis` の `/tx_info` 同時実行数 | — | `--koios-tx-info-concurrency` | — | 既定値は `8` です。同時に処理する `/tx_info` リクエスト数を `1` から `64` の範囲で指定します。 |

`--koios-tx-info-batch-size` と `--koios-tx-info-concurrency` は Dingo ノード本体ではなく、`node-parity from-genesis` サブコマンドでのみ使用できます。これらに YAML キーや環境変数はありません。

ファイルから読み取る値は、次の要件を満たす必要があります。

- パスは通常ファイルを指定する必要があります。ディレクトリ、デバイス、その他の通常ファイル以外は拒否されます。
- ファイル内容は最大 `64 KiB` です。末尾の `CR` と `LF` を除去し、空または空白のみの内容を拒否します。
- 権限または ACL はプラットフォームのセキュリティポリシーを満たす必要があります。Unix ではファイルとパスのすべての祖先ディレクトリをプロセスユーザーまたは root が所有している必要があります。ファイルによる信頼またはブートストラップの確認に関係する祖先ディレクトリがグループまたは他のユーザーに書き込み可能な場合、sticky bit が必要です。setgid だけでは不十分で、Kubernetes の `fsGroup` によるボリュームルートも、他のグループメンバーがエントリの名前を変更できるため要件を満たしません。sticky bit を設定するか、グループと他のユーザーの書き込み権限を削除してください。sticky bit のあるディレクトリはこの書き込み条件を満たしますが、所有者の確認は引き続き行います。ファイルは所有者とグループのアクセスを許可できますが、その他のユーザーには許可できません。Windows の ACL では所有者、Administrators、SYSTEM のみを許可できます。
- エラーでは値またはパスを示しますが、ファイル内容は含めません。

<a id="token-registry-manifest-authentication"></a>

### トークンレジストリのマニフェスト認証

トークンレジストリの同期では、公開アーカイブまたは署名付きミラーを使用できます。公開アーカイブを使用する場合は `tokenRegistry.manifestUrl` と `tokenRegistry.trustedManifestKey` の両方を空にします。署名付きミラーを使用する場合は両方を設定し、片方だけの設定は無効になります。

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と動作 |
| --- | --- | --- | --- | --- |
| 署名付きマニフェスト URL | `tokenRegistry.manifestUrl` | `--token-registry-manifest-url` | `DINGO_TOKEN_REGISTRY_MANIFEST_URL` | 既定では空です。公開アーカイブでは空のままにし、署名付きミラーでは `trustedManifestKey` とともに設定します。設定する場合は絶対 HTTPS URL を指定します。 |
| 信頼するマニフェスト鍵 | `tokenRegistry.trustedManifestKey` | `--token-registry-trusted-manifest-key` | `DINGO_TOKEN_REGISTRY_TRUSTED_MANIFEST_KEY` | 既定では空です。公開アーカイブでは空のままにし、署名付きミラーでは `manifestUrl` とともに設定します。設定する場合は 32 バイトの Ed25519 公開鍵を 16 進数で指定します。 |
| マニフェストのロールバックを許可 | `tokenRegistry.allowRollback` | `--token-registry-allow-rollback` | `DINGO_TOKEN_REGISTRY_ALLOW_ROLLBACK` | 既定値は `false`。署名付きミラーで公開者による意図的なロールバックを許可する場合のみ `true` にします。 |

`tokenRegistry.sourceUrl` を明示する場合、それも絶対 HTTPS URL である必要があります。公開アーカイブでは署名付きマニフェストなしでアーカイブを同期します。署名付きミラーでは、スナップショットの適用前に署名付きマニフェストを、設定したアーカイブ URL、正確な圧縮サイズ、BLAKE2b-256 ダイジェストに対して検証します。ロールバック検査に用いるシーケンス番号もマニフェストから取得します。

署名付きミラーでは、未認証、不一致、不完全なスナップショットを拒否します。`allowRollback` が `true` でない限り、小さいシーケンス番号も拒否し、同じシーケンス番号でダイジェストが変わる場合も拒否します。拒否されたスナップショットが最後に受け入れたものを置き換えることはありません。

<a id="token-registry-header-credentials"></a>

### トークンレジストリのヘッダー認証情報

認証付きトークンレジストリミラーの認証情報には `tokenRegistry.headerSecrets` を使用します。YAML ではヘッダー名から秘密の値へのマップを指定します。

```yaml
tokenRegistry:
  headerSecrets:
    Authorization: "Bearer <token>"
```

環境変数は `DINGO_TOKEN_REGISTRY_HEADER_SECRETS` で、`name:value` の組をカンマで区切ります。最初のコロンで各組を分割するため、値は追加のコロンを含められますが、カンマは含められません。プロセス一覧で認証情報が見えるため、CLI フラグはありません。

Dingo は出力する設定とエラーからヘッダー値を秘匿します。ヘッダー認証情報を持つリクエストは、HTTPS の取得元 URL またはループバックの取得元を使用する必要があります。不正なヘッダー名や値、およびトランスポートやリクエストで使用する予約済みヘッダー名は拒否されます。リダイレクトでスキームまたはホストが変わる場合は、追従前に設定した認証情報を削除します。

<a id="block-production"></a>

### ブロック生成

Dingo v0.94.0 は `ForgePrimaryChainTipToleranceSlots` と `forgePrimaryChainTipToleranceSlots` を YAML、CLI、環境変数でサポートしていません。別のフィールドに置き換えるのではなく、これらの設定を削除してください。

任意の `forgeAppliedTipStalenessSlots` は、YAML、CLI フラグ `--forge-applied-tip-staleness-slots`、環境変数 `DINGO_FORGE_APPLIED_TIP_STALENESS_SLOTS` で設定します。既定値の `0` は上限を無効にします。裏付け確認済みの上流ターゲットがある場合のみ評価し、ターゲットが不明な場合は無視します。

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と検証 |
| --- | --- | --- | --- | --- |
| Leios エンダーブロックのトランザクション参照数上限 | `forgeEbMaxTxRefs` | `--forge-eb-max-tx-refs` | `DINGO_FORGE_EB_MAX_TX_REFS` | v0.102.0 の既定値は `0` です。`0` はオペレーターが設定する参照数上限だけを無効にします。プロトコル上限とエンコードサイズ上限は引き続き適用されます。正の値を設定すると、その値がプロトコルまたはエンコードサイズから決まる上限より低い場合、その値を選択上限として適用します。 |

#### 複数プールのブロック生成

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と検証 |
| --- | --- | --- | --- | --- |
| 複数プールのブロック生成 | `blockProducerPools` | — | — | YAML 専用です。省略または空リストの場合、Dingo は既存のトップレベルの単一プール設定を使用します。1 つ以上のエントリを指定すると、Dingo は関連するトップレベルの `shelley*` 鍵と KES 設定を各エントリの設定で置き換えます。 |

各エントリには `shelleyVrfKey`、`shelleyOperationalCertificate`、および KES ソースを 1 つ指定します。KES ソースには、`shelleyKesKey`、`shelleyKesAgentSocket`、`shelleyKesAgentAddress`、`shelleyKesAgentAddresses` のいずれかを使用します。Dingo は `shelleyKesAgentAddress` と `shelleyKesAgentAddresses` の同時指定を拒否します。KES エージェントの追加設定には、`shelleyKesAgentMode`、`shelleyKesAgentClientCertFile`、`shelleyKesAgentClientKeyFile`、`shelleyKesAgentServerSpkiSha256`、`shelleyKesAgentCaFile`、`shelleyKesAgentPlaintext`、`shelleyKesAgentProfile` を使用できます。これらのネストしたキーには個別の CLI フラグや環境変数のバインディングがありません。

リストにエントリを指定する場合、Dingo は関連するトップレベルの `shelleyVrfKey`、`shelleyKesKey`、`shelleyOperationalCertificate`、`shelleyKesAgentSocket`、`shelleyKesAgentMode`、`shelleyKesAgentAddress`、`shelleyKesAgentAddresses`、`shelleyKesAgentClientCertFile`、`shelleyKesAgentClientKeyFile`、`shelleyKesAgentServerSpkiSha256`、`shelleyKesAgentCaFile`、`shelleyKesAgentPlaintext`、`shelleyKesAgentProfile` との混在を拒否します。Dingo は運用証明書のパスの重複を拒否します。複数のプールが同じリモート KES リスナーを使用する場合は、各プールに異なる `shelleyKesAgentProfile` を設定します。プロファイルが異なれば、Dingo はリモートアドレスの共有を拒否しません。トップレベルの `shelleyKesAgentSignTimeout` と `shelleyKeyWatchInterval` はすべてのプールに適用されます。

#### リモート KES エージェント

| 設定 | YAML キー | CLI フラグ | 環境変数 | 既定値と検証 |
| --- | --- | --- | --- | --- |
| リモート KES エージェントアドレス | `shelleyKesAgentAddress`（トップレベルまたは `blockProducerPools` の各エントリ） | `--shelley-kes-agent-address` | `SHELLEY_KES_AGENT_ADDRESS` | 既定値は空です。リモート署名リスナーの `host:port` アドレスを指定します。この設定は sign モードを選択します。`shelleyKesAgentAddresses` と同時には設定できず、ローカルの `shelleyKesKey` または `shelleyKesAgentSocket` とも併用できません。 |
| リモート KES エージェントアドレス一覧 | `shelleyKesAgentAddresses`（トップレベルまたは `blockProducerPools` の各エントリ） | `--shelley-kes-agent-addresses` | `SHELLEY_KES_AGENT_ADDRESSES` | 既定値は空のリストです。順序付きの `host:port` リストを指定します。各要素には空でないホストと `1` から `65535` のポートが必要です。`shelleyKesAgentAddress` と同時には設定できず、ローカルの `shelleyKesKey` または `shelleyKesAgentSocket` とも併用できません。 |
| リモート KES エージェントプロファイル | `shelleyKesAgentProfile`（トップレベルまたは `blockProducerPools` の各エントリ） | `--shelley-kes-agent-profile` | `SHELLEY_KES_AGENT_PROFILE` | 既定値は空です。リモートアドレスなしでは設定できません。同じリモートリスナーを共有するプールはそれぞれこの値を設定し、異なるプロファイル名を使用します。CLI フラグと環境変数はトップレベル設定に適用します。 |
| リモート KES エージェントのサーバー鍵ピン | `shelleyKesAgentServerSpkiSha256`（トップレベルまたは `blockProducerPools` の各エントリ） | `--shelley-kes-agent-server-spki-sha256` | `SHELLEY_KES_AGENT_SERVER_SPKI_SHA256` | 既定値は空です。エージェントの TLS 証明書の SubjectPublicKeyInfo の SHA-256 を 16 進数で指定します。この値はエージェントが起動時に `server_spki_sha256` としてログに出力します。Dingo は前後の空白を除去し、ちょうど 64 文字の 16 進数を要求します。設定した場合、Dingo は認証局ではなくこのピンのみでエージェントを認証します。空の場合、Dingo はアドレスのホスト名に対してシステムのルート証明書による標準の x509 検証を行います。Unix では `SSL_CERT_FILE` と `SSL_CERT_DIR` でプライベート CA を指定できます。`shelleyKesAgentPlaintext` とは併用できません。 |
| リモート KES エージェントのサーバー CA ファイル | `shelleyKesAgentCaFile`（トップレベルまたは `blockProducerPools` の各エントリ） | `--shelley-kes-agent-ca-file` | `SHELLEY_KES_AGENT_CA_FILE` | 既定値は空です。エージェントの TLS 証明書を検証するプライベート CA バンドルのパスを指定します。設定するとシステムのルート証明書の代わりにこの CA バンドルを使用し、サーバー鍵ピンも設定した場合は両方を検証します。CA バンドルが変更されると、Dingo は新しいセッションで再読み込みします。`shelleyKesAgentPlaintext` とは併用できません。 |
| リモート KES エージェントのクライアント証明書 | `shelleyKesAgentClientCertFile`（トップレベルまたは `blockProducerPools` の各エントリ） | `--shelley-kes-agent-client-cert-file` | `SHELLEY_KES_AGENT_CLIENT_CERT_FILE` | 既定値は空です。リモートエージェントに提示するこのノードの PEM 形式の TLS クライアント証明書のパスです。任意の設定で、`shelleyKesAgentClientKeyFile` と組で設定するか、両方とも空にします。両方を設定すると相互 TLS になるのは、エージェントがクライアント証明書を要求する場合に限ります。要求するかどうかはエージェントが決め、Bursa は `kes_agent.attested_client_ca_file` が設定されている場合にのみ要求します。設定しない場合はクライアント証明書を送信しません。`shelleyKesAgentPlaintext` とは併用できません。 |
| リモート KES エージェントのクライアント鍵 | `shelleyKesAgentClientKeyFile`（トップレベルまたは `blockProducerPools` の各エントリ） | `--shelley-kes-agent-client-key-file` | `SHELLEY_KES_AGENT_CLIENT_KEY_FILE` | 既定値は空です。リモートエージェントに使用するこのノードの PEM 形式の TLS クライアント鍵のパスです。Dingo はクライアント証明書のないクライアント鍵、および鍵のない証明書を拒否します。 |
| リモート KES エージェントの平文 TCP | `shelleyKesAgentPlaintext`（トップレベルまたは `blockProducerPools` の各エントリ） | `--shelley-kes-agent-plaintext` | `SHELLEY_KES_AGENT_PLAINTEXT` | 既定値は `false` です。`true` にすると、リモートエージェントとの接続に TLS ではなく平文 TCP を使用します。サービスメッシュのサイドカーなど、別の仕組みが接続を保護する構成向けです。エージェント側の対応する設定は `kes_agent.attested_plaintext` です。サーバー鍵ピン、サーバー CA、クライアント証明書、クライアント鍵には TLS が必要なため、Dingo はこの設定と `shelleyKesAgentServerSpkiSha256`、`shelleyKesAgentCaFile`、`shelleyKesAgentClientCertFile`、`shelleyKesAgentClientKeyFile` の併用を拒否します。 |
| KES エージェントの署名タイムアウト | `shelleyKesAgentSignTimeout`（トップレベルのみ） | `--shelley-kes-agent-sign-timeout` | `SHELLEY_KES_AGENT_SIGN_TIMEOUT` | 既定値は `0` で、クライアントの既定値 `500ms` を使用します。KES エージェントとの sign モードの 1 回の往復を制限します。`1s` 未満の正の期間を指定します。Dingo は負の値または `1s` 以上の値を設定検証時に拒否します。ブロック生成はスロットに合わせたループ上で署名処理を同期的に呼び出すため、タイムアウトは 1 スロット未満にする必要があります。すべてのプールに適用されます。 |

`blockProducerPools` では、`shelleyKesAgentSignTimeout` 以外のこの表の設定を YAML で各プールに設定します。プロファイルを省略できるのは、同じリモートアドレスを他のプールが使用しない場合に限ります。同じアドレスを共有するプールはそれぞれ異なる `shelleyKesAgentProfile` を設定する必要があり、Dingo はプロファイルの欠落または重複を拒否します。

リモートエージェントとの接続は既定で TLS 1.3 を使用します。Dingo はサーバー鍵ピンが設定されていればそのピンで、`shelleyKesAgentCaFile` が設定されていればその CA バンドルで、どちらも設定されていなければ標準の x509 検証でエージェントを認証します。サーバー鍵ピンと CA バンドルを両方設定した場合は両方の検証に合格する必要があります。CA バンドル、クライアント証明書、クライアント鍵はファイル変更後の新しいセッションで再読み込みします。アドレス以外のこの表の各設定は、`shelleyKesAgentAddresses` のすべてのアドレスに適用されます。サーバー鍵ピン、サーバー CA、クライアント証明書、クライアント鍵、平文 TCP、プロファイルには `shelleyKesAgentAddress` または `shelleyKesAgentAddresses` が必要です。アドレスがない場合、Dingo はこれらの設定を拒否します。

<a id="shelley-kes-agent-socket"></a>

#### Shelley KES エージェントソケット

`--shelley-kes-agent-socket` はファイルシステムのソケットパスと Linux の抽象ソケットアドレスに対応します。相対パスはクライアント構築時に一度解決し、再接続でもそのパスを再利用します。`@` で始まる抽象アドレスは保持し、NUL 文字で始まるアドレスは構築時に拒否します。プラットフォームのソケット長制限も適用します。

<a id="kupo-provider"></a>

### Kupo プロバイダー

任意の Kupo プロバイダーは `plugins.api.kupo` の下に設定します。組み込みプロバイダーには `provider: "builtin"` を使用します。Kupo には `storageMode: api` が必要です。CLI では `--kupo-provider` でプロバイダーを選択します。`plugins.api.kupo.config.port` を `0` にすると Kupo リスナーを無効にします。

サンプルには、リレー、API/データ、ブロックプロデューサー、アーカイブ、履歴期限切れ、開発用ノードの構成例もコメントとして含まれます。コンセンサス、ブロック生成、ネットワーク公開範囲を変更する設定を有効にする前に、各構成例の注意事項を確認してください。


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
