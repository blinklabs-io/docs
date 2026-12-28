---
title: コマンドラインガイド
description: Bursaコマンドラインガイド。
---

これでコマンドラインを使用してCardanoウォレットを作成し、ウォレット管理に必要なすべてのファイルを出力できます。また、APIを起動してAPI Swaggerドキュメントにアクセスすることもできます。

Bursaは、マルチシグネチャスクリプト、ハッシュ、鍵の生成にも使用できます。これにはCardanoステークプールの運用に必要な鍵や証明書も含まれます。

現在、Bursaが実行できるコマンドのカテゴリは11個あり、Cardanoユーザーにとって強力なツールとなっています。

> **Bursaコマンドカテゴリ**
> 1. [wallet](#wallet) &nbsp; - Cardanoウォレットの管理に必要なウォレットおよびファイルを生成するコマンド
> 2. [api](#api)  &emsp;&nbsp;&nbsp; - APIを実行するコマンド
> 3. [kes-agent](#kes-agent) &emsp;&nbsp;&nbsp; - KESエージェントを実行するコマンド
> 4. [cert](../004-cert-commands)   &emsp;&nbsp; - 各種Cardano証明書を生成するコマンド
> 5. [hash](../005-hash-commands)  &nbsp;&nbsp;&nbsp; - Cardanoで使用される暗号ハッシュを生成するコマンド
> 6. [script](../006-script-commands) &nbsp;&nbsp; - マルチシグネチャ操作用のコマンド
> 7. [address](../007-address-commands) - Cardanoアドレスを操作するコマンド
> 8. [key](../008-key-commands)  &emsp;&nbsp;&nbsp; - ニーモニックから個別の鍵を導出するコマンド
> 9. [tx](#tx) - オフライントランザクション操作
> 10. [sign](#sign) - CIP-8/CIP-30メッセージの署名と検証
> 11. [signer](#signer) - リモート署名サービス

証明書とアドレスのコマンドで検証鍵を指定する場合は、コマンドが期待する役割の `cardano-cli` 鍵エンベロープを使用します。Bursaは別の役割のエンベロープ、署名鍵エンベロープ、またはエンベロープが必要な場所での生の16進数やBech32入力を拒否します。`--kes-vkey` は例外で、記載されているBech32、16進数、またはKESエンベロープ形式を引き続き受け付けます。

***

<a name="wallet"></a>

<a id="use-command-line-to-create-a-wallet-and-output-wallet-files"></a>

## コマンドラインでウォレットを作成しウォレットファイルを出力

コマンドラインを使用してウォレットを作成し、Cardanoウォレット管理に必要なすべてのファイルを出力できます。

この例では、`--output`フラグを使用して出力先ディレクトリを指定し、`dev`フォルダにウォレットファイルを作成します。

```
./bursa wallet create --output dev
```

![bursa-wallet-create-with-output-string](/bursa-wallet-create-with-output-string.png)

これで`dev`ディレクトリにすべてのウォレットファイルが作成されます。

![bursa-wallet-files](/bursa-wallet-files.png)

### ウォレットの復元と確認

保護されたファイルから既存のBIP-39ニーモニックを読み込み、生成された鍵ファイルを確認します。

```sh
./bursa wallet restore --mnemonic-file dev/seed.txt --output restored-wallet
./bursa wallet load --dir restored-wallet
```

`--output` を指定するとアドレスと鍵ファイルを書き出し、省略するとアドレスのみをログに出力します。復元ではニーモニックを出力先にコピーしません。ニーモニックと署名鍵ファイルは非公開で安全にバックアップしてください。ニーモニックの入力元は、非推奨の `--mnemonic`、`MNEMONIC` 環境変数、`--mnemonic-file`、デフォルトの `seed.txt` ファイルの順で確認されます。`--mnemonic-file` を使う場合は `MNEMONIC` を解除してください。`--mnemonic` と `--password` 引数は他のローカルユーザーに見えるため非推奨です。代わりに `--mnemonic-file` と `--password-file` を使用してください。BIP-39パスワードを使って導出したウォレットには `--password-file /path/to/password.txt` を指定します。これは鍵の導出用パスワードであり、出力ファイルの暗号化ではありません。

`wallet load` は既存の鍵ファイルを読み込み、新しいウォレットを導出しません。秘密鍵の16進数は標準では非表示で、`--show-secrets` を明示すると表示されます。各オプションは `./bursa wallet restore --help` と `./bursa wallet load --help` で確認できます。

***

<a name="api"></a>

<a id="use-command-line-to-start-api"></a>

## コマンドラインでAPIを起動

APIを使用したい場合は、以下のコマンドを実行してコマンドラインから起動できます。

```
./bursa api
```

![bursa-start-api](/bursa-start-api.png)

<a id="access-api-swagger-documentation"></a>

## API Swaggerドキュメントにアクセス

IP:port/swagger/index.htmlにアクセスしてBursa APIを確認できます。必要に応じてIPとポートを調整してください。

```
http://localhost:8080/swagger/index.html
```

![bursa-swagger](/bursa-swagger.png)

ループバック以外でAPIを公開する場合は、TLS 1.3以降とBearer認証を使用します。詳しいTLS要件は[設定リファレンス](../009-configuration-reference)を参照してください。

<a name="kes-agent"></a>

<a id="use-command-line-to-start-kes-agent"></a>

## コマンドラインで `kes-agent` を起動

`kes-agent` は `serve-key` または `sign` モードで起動します。設定ファイルは、以下のコマンドの `--config` フラグで指定します。

```
./bursa kes-agent --config /path/to/kes-agent.yaml
```

`--config` にはYAML設定ファイルのパスを指定します。フラグを省略した場合は、`BURSA_CONFIG` 環境変数で設定ファイルのパスを指定できます。

<a id="kes-agent-control"></a>
### `kes-agent` の制御コマンド

稼働中の `kes-agent` にローカル制御ソケット経由でコマンドを送るには、`bursa kes-agent control` を使用します。制御ソケットは次の規則で選択します。

- `--socket <path>` を指定すると、そのパスを使用します。この指定は設定ファイルの値より優先されます。
- `--socket` を省略すると、`--config <path>` で指定した YAML ファイルの `kes_agent.control_socket` を使用します。
- `--config` も省略した場合は、環境変数 `BURSA_CONFIG` で選択した YAML ファイルの `kes_agent.control_socket` を使用します。これ以外の方法では制御ソケットを検出しません。

`--profile <name>` は、複数のプロファイルを持つエージェントでコマンドを実行するプロファイルを指定します。プロファイルを指定しない `info` はすべてのプロファイルを一覧表示し、単一プロファイルのエージェントでは `--profile` を省略できます。

次のサブコマンドを使用できます。

- `info` はエージェントの鍵の状態を表示します。
- `gen-staged-key [--out <path>] [--attestation-out <path>]` はステージ済み KES 鍵を生成し、検証鍵を表示します。`--out` を指定すると、検証鍵を `cardano-cli` エンベロープとして指定したファイルに書き込みます。`--attestation-out` は任意で、エージェントが返す署名済みステージ済み鍵アテステーションを、署名者が運用証明書を要求するための JSON として指定したファイルに書き込みます。`--out` が書き込む KES 検証鍵の `cardano-cli` エンベロープとは別の出力です。`sign` モードでアテステーション対応 TLS リスナーを設定した場合、エージェントはアテステーションを返します。既定では、生成時点でリスナーが使用するTLS鍵がアテステーションの署名主体となり、TLS鍵をローテーションすると、再起動なしで次回生成するアテステーションから新しい鍵に追随します。`kes_agent.staged_key_attestation_key_file` を設定すると、エージェントはTLS鍵とは独立した ML-DSA-65 鍵でアテステーションに署名します。`serve-key` モードやアテステーション対応リスナーのない設定ではアテステーションを返しません。`--attestation-out` を指定したときにアテステーションが返されない場合、CLI は失敗し、空のファイルを作成しません。エージェントからの応答を先に表示し、どちらの出力も既存のファイルを置き換えません。
- `install-key --opcert <path>` は、必須の `--opcert` で指定した `NodeOperationalCertificate` の `cardano-cli` エンベロープを読み込み、ステージ済み鍵をインストールします。
- `drop-key --target <value>` は、必須の `--target` で指定した鍵を削除します。`<value>` には `staged`、`active`、`all` のいずれかだけを指定できます。ローカル制御で実行すると、選択したインストール済みまたはステージ済みのレコードを設定済み共有ストアから削除し、レプリカを同期して削除済みの鍵を提供しないようにします。古いステージ済み鍵の表示を削除し、キューに入った鍵プッシュも破棄します。共有ストアからの削除に失敗した場合、ローカルの鍵を消去したうえでエラーを返すため、ストアが利用可能になってからコマンドを再実行します。

各サブコマンドはエージェントの応答をJSONとして出力し、バイト列のフィールドを16進数で表示します。アテステーションが存在する場合、エージェントは `attestation_spki_sha256` を応答に含め、アテステーションに署名した鍵のSPKIのSHA-256値を示します。`kes_agent.staged_key_attestation_key_file` を設定しない場合、この値は生成時点でリスナーが使用するTLS鍵のSPKIを示します。設定した場合、この値は専用のML-DSA-65ステージ済み鍵アテステーションIDを示すため、TLSの `server_spki_sha256` ピンとは別になります。対応する署名権限にはアテステーションのピンを使用します。エージェントがコマンドを拒否すると、CLIは応答を表示したうえで0以外の終了コードを返します。1回の制御要求には30秒の制限があり、要求をキャンセルすると待機中のソケット入出力を直ちに停止します。

この設定では、Bursaはアテステーション対応リスナーで相互TLS（mTLS）とクライアント証明書の検証を行い、検証済みクライアント証明書のSPKI SHA-256が対象プロファイルの `control_client_spki_sha256` に登録されているか、証明書のCommonNameが `control_client_common_names` に登録されている場合にだけリモート制御を許可します。CommonNameは検証済み証明書の、他の属性を持たない単一のCommonNameと完全一致し、リスト内の前後の空白を除いた空でない名前を使用します。SPKIリストとCommonNameリストは併用できます。単一プロファイルでは、制御の許可リストに対応する環境変数として `KESAGENT_CONTROL_CLIENT_SPKI_SHA256` と `KESAGENT_CONTROL_CLIENT_COMMON_NAMES` を使用します。リモート署名には別の `sign_client_spki_sha256` または `sign_client_common_names` と、`KESAGENT_SIGN_CLIENT_SPKI_SHA256` または `KESAGENT_SIGN_CLIENT_COMMON_NAMES` を使用します。制御の許可は署名を許可せず、署名の許可は制御を許可しません。リモートで許可するコマンドは `info`、`gen-staged-key`、`install-key` です。Bursaはリモートの `drop-key` を拒否するため、`drop-key` はローカル制御ソケットからのみ実行できます。ローカルの `drop-key` は共有ストアからも選択したレコードを削除します。詳細は[設定リファレンス](../009-configuration-reference#remote-listener)を参照してください。

TLS証明書、TLS鍵、クライアントCAファイルを変更すると、Bursaは次回のTLSハンドシェイクから新しい接続に新しいファイルを使用し、既存のセッションを中断しません。運用側は各ファイルを完全な内容で用意してからリネームで公開し、クライアントCAバンドルに解析可能な証明書PEMをすべて含めます。読み込みに失敗すると、Bursaは直前に証明書と鍵を同時に読み込めた組み合わせ、および最後に正常に読み込めたCAバンドルを使い続けます。TLS 1.3の動作は維持されます。

#### KES 鍵のローテーション

次の順序で KES 鍵をローテーションします。運用証明書はエージェントではなく、プールのコールド鍵を使ってオフラインで発行します。

1. `gen-staged-key` でステージ済み鍵を生成します。
2. 生成した検証鍵に対する運用証明書を、プールのコールド鍵でオフライン発行します。
3. `install-key` で運用証明書をインストールします。
4. `info` でエージェントの状態を確認します。

```sh
./bursa kes-agent control --config /path/to/kes-agent.yaml gen-staged-key --out kes.vkey
# kes.vkey に対する運用証明書をプールのコールド鍵でオフライン発行し、node.cert として保存
./bursa kes-agent control --config /path/to/kes-agent.yaml install-key --opcert node.cert
./bursa kes-agent control --config /path/to/kes-agent.yaml info
```

`kes_agent.mode` に `serve-key` または `sign` を設定します。`kes_agent` YAML のフィールドと環境変数、および必須のソケット、鍵、タイミング設定については[設定リファレンス](../009-configuration-reference)を参照してください。

### `kes-agent` の `sign` モードで受け付けるヘッダーボディ

`sign` モードは、`message` に Praos（Babbage/Conway）の10フィールドのヘッダーボディと、ネイティブ Dijkstra の12フィールドのヘッダーボディを指定できます。`message` には、署名対象と同じアンタグ付き CBOR ヘッダーボディを1つだけ指定し、末尾バイトを追加しないでください。トップレベルのフィールド数は正確に10または12である必要があり、サイズ超過または形式不正のボディ、タグ付き CBOR、およびこの条件を満たさないボディをエージェントは拒否します。Dijkstra の `leios_announcement` のサイズ値には、符号なし整数の CBOR ワイヤー型を使用してください。

エージェントは、不正な入力をプロファイルのルーティング、認証、またはガード処理に進む前に拒否します。拒否時は `period` のフロアと署名済みスロットのガード状態を変更しません。署名に成功した場合、エージェントは再エンコードしたボディではなく、受信した `message` の元のバイト列に署名します。プロトコルの詳細は[Bursa KESエージェントワイヤープロトコル](https://github.com/blinklabs-io/bursa/blob/main/docs/signer/kes-agent-protocol.md)、設定項目は[設定リファレンス](../009-configuration-reference)を参照してください。

### `kes-agent` の準備状態を確認

以下のコマンドはエージェントが準備完了の場合にのみ正常終了します。exec readiness probeとして利用できます。

```sh
bursa kes-agent ready --config /path/to/kes-agent.yaml
```

***

<a name="tx"></a>

## オフライントランザクション操作

`tx` コマンドはノードに接続せず、既存のトランザクションを確認して署名します。`unsigned.tx` には16進数CBOR、または `cborHex` を含むJSONテキストエンベロープを指定します。テキストエンベロープの型にEraが含まれている場合、BursaはそのEraを使用します。`--era`も指定する場合は、エンベロープのEraと一致させてください。

`tx build` は例外で、ノードのプロトコルパラメータを取得してプール操作トランザクションを構築します。`--socket-path`、`--network`、`--change-address` を指定し、ノードに接続できる状態で実行してください。`tx decode`、`tx sign`、`tx witness`、`tx assemble` は既存ファイルの検査や署名を行うオフライン操作です。

```sh
./bursa tx build \
  --socket-path /path/to/node.socket \
  --network mainnet \
  --change-address "$CHANGE_ADDRESS" \
  --max-fee 3000000 \
  --out-file unsigned.tx
```

`--max-fee` の既定値は `2_000_000` lovelace（2 ADA）です。Bursa はノードから取得したパラメータに基づく最小手数料がこの上限を超えると、トランザクションの構築を失敗させます。必要な場合は、上の例のように `--max-fee` に、より大きい lovelace 値を明示してください。

`tx sign`、`tx witness`、`tx assemble` は `--era` でトランザクションの era を指定できます。`--era` には、たとえば `babbage` または `conway` を指定します。入力が era を宣言せず、そのCBORが複数の era で有効になる場合は `--era` が必要です。

入力が `Tx ConwayEra` のような era を宣言するJSONテキストエンベロープであれば、`--era` を省略してもその宣言から era を解決します。eraを宣言しない生のCBORは、そのCBORが1つの era でだけ有効になる場合に限り、`--era` なしで使用できます。`--era` の値と入力エンベロープが宣言する era が一致しない場合、コマンドはエラーになります。

```sh
./bursa tx decode --tx-file unsigned.tx
./bursa tx id --tx-file unsigned.tx
./bursa tx sign --tx-file unsigned.tx \
  --signing-key-file dev/payment.skey --era Conway --out-file signed.tx
```

CBORが複数の era で有効になる場合は、`--era` で era を明示します。

```sh
./bursa tx sign --tx-file unsigned.tx --era conway \
  --signing-key-file dev/payment.skey --out-file signed.tx
```

複数の署名鍵を使うには `--signing-key-file` を繰り返します。別々に署名する場合は、分離したウィットネスを作成し、同じトランザクションに結合します。

```sh
./bursa tx witness --tx-file unsigned.tx \
  --signing-key-file dev/payment.skey --era Conway --out-file payment.witness
./bursa tx assemble --tx-file unsigned.tx \
  --witness-file payment.witness --era Conway --out-file assembled.tx
```

追加のウィットネスには `--witness-file` を繰り返します。入力のEraは次の規則で解決します。

- `--era` は `Shelley`、`Allegra`、`Mary`、`Alonzo`、`Babbage`、`Conway`、`Dijkstra` を受け付け、大文字と小文字を区別しません。
- Eraを宣言しない16進数CBORまたは従来の型なし `Tx` エンベロープは、CBORが1つのEraに明確に解決できる場合に限り `--era` なしで使用できます。
- 複数のEraで有効な曖昧なCBORにはEraを推測しません。`--era` を指定するか、`Tx ConwayEra` のようにEraを含むテキストエンベロープを使用してください。
- Bursaは未知のEraを受け付けません。エンベロープに記載されたEraと `--era` が一致しない場合もエラーになります。

署名済みおよび結合済みの出力はJSONテキストエンベロープです。出力型は次のとおりです。

- Shelley: `TxSignedShelley`
- Allegra: `Tx AllegraEra`
- Mary: `Tx MaryEra`
- Alonzo: `Tx AlonzoEra`
- Babbage: `Tx BabbageEra`
- Conway: `Tx ConwayEra`
- Dijkstra: `Tx DijkstraEra`
- Byron: `Tx`

分離ウィットネスの出力型は次のとおりです。

- Shelley: `TxWitness ShelleyEra`
- Allegra: `TxWitness AllegraEra`
- Mary: `TxWitness MaryEra`
- Alonzo: `TxWitness AlonzoEra`
- Babbage: `TxWitness BabbageEra`
- Conway: `TxWitness ConwayEra`
- Dijkstra: `TxWitness DijkstraEra`
- Byron: `TxWitness`

これらの出力は `--out-file` に書き出し、省略時は標準出力に表示します。

APIでは、`/api/tx/sign` と `/api/tx/assemble` の `tx_cbor` にも同じEra解決規則を適用します。複数のEraで有効なraw CBORまたは型なしエンベロープを送信するとHTTP `400`を返します。その場合は、`Tx ConwayEra` のようにEraを含むテキストエンベロープとして `tx_cbor` を送信してください。`tx decode --protocol-params protocol-parameters.json` はCardanoプロトコルパラメータのJSONファイルから最小手数料も推定します。オプションは `./bursa tx --help` と各サブコマンドの `--help` で確認できます。

<a name="sign"></a>

## メッセージの署名と検証

`sign data` はCIP-8/CIP-30 COSE署名と公開鍵をJSONで出力します。`ADDRESS_HEX` には署名鍵に対応するアドレスのバイト列を16進数で設定します（Bech32アドレス文字列ではありません）。署名後、返された `signature` と `key` の値を `SIGNATURE_HEX` と `COSE_KEY_HEX` に設定します。

```sh
./bursa sign data --address "$ADDRESS_HEX" --payload 'Hello Cardano' \
  --signing-key-file dev/payment.skey
./bursa sign verify --signature "$SIGNATURE_HEX" --key "$COSE_KEY_HEX" \
  --payload 'Hello Cardano'
```

バイナリデータには `--payload` の代わりに `--payload-hex` を使います。期待するペイロードを指定した検証は、成功時に `VALID` を表示し、失敗時はエラーで終了します。

<a name="signer"></a>

## リモート署名サービスの起動

`signer` コマンドは、カストディバックエンド、呼び出し元の権限、鍵ポリシー、二重署名防止ウォーターマークの設定に従い、認証されたリモート署名リクエストを処理します。

```sh
./bursa signer --config /path/to/signer.yaml
```

`bursa signer` は位置引数を受け付けません。未知のサブコマンドや誤記したサブコマンドは、サービスの起動前にエラーになります。

### `signer counter-reset`

```sh
./bursa signer counter-reset --config /path/to/signer.yaml \
  --key "$COLD_KEY_HASH" --chain-counter 10 --yes
```

プロファイル付きバックエンド（SOPSを含む）のカウンターを選択する場合は、設定済みのプロファイルを `--profile <configured-profile>` で指定します。プロファイル付きバックエンドが存在し、プロファイルなしのバックエンドを選択する場合は `--unprofiled` を指定します。プロファイル付きバックエンドが存在しない設定では、どちらのセレクターも必要ありません。完全な手順は[署名サービス運用ガイド](https://github.com/blinklabs-io/bursa/blob/main/docs/signer/runbook.md)を参照してください。

`--config` を省略すると、`BURSA_CONFIG` がYAMLファイルを選択します。認証方式を少なくとも1つ設定してください。JWT Bearer、mTLSクライアント証明書、登録鍵によるリクエスト署名に対応しています。起動前に[署名サービス運用ガイド](https://github.com/blinklabs-io/bursa/blob/main/docs/signer/runbook.md)を参照し、[設定例](https://github.com/blinklabs-io/bursa/blob/main/docs/signer/signer.example.yaml)のカストディ、認証、TLS、呼び出し元の権限、永続ウォーターマークを調整してください。[署名サービス概要](https://github.com/blinklabs-io/bursa/blob/main/docs/signer/README.md)にはAPI仕様とセキュリティガイドへのリンクがあります。

### Confidential Spaceワークロード

`bursa confidential-space-workload` の `--profile <name>` と `--create-profile-counter <name>` はそれぞれ繰り返し指定できます。各プロファイルのカウンターは別々のCloud Storageオブジェクトを使用します。アクティブな鍵で起動するワークロードは、欠落したプロファイルのカウンターを自動的に再作成しません。欠落したカウンターを作成する場合は、対象のプロファイルを `--create-profile-counter` で明示して起動します。

```sh
./bursa confidential-space-workload \
  --audience "$WORKLOAD_AUDIENCE" \
  --kms-key "$KMS_KEY_RESOURCE" \
  --wrapped-key-file /var/lib/bursa/pool-key.wrapped \
  --counter-bucket "$COUNTER_BUCKET" \
  --counter-object pool-counter \
  --wif-credentials /etc/bursa/wif.json \
  --tls-cert-file /etc/bursa/workload.crt \
  --tls-key-file /etc/bursa/workload.key \
  --require-hybrid-tls \
  --client-ca-file /etc/bursa/signer-ca.crt \
  --profile pool@mainnet --profile pool@preview \
  --create-profile-counter pool@preview
```

Confidential Space の VM には永続ストレージがありません。ローカルの状態を持たずにワークロードを実行するには、`--state-secret` でラップされたプール鍵とすべてのプロファイルのカウンターを Secret Manager に保存し、`--tls-secret` でワークロードの HTTPS 証明書を別の Secret Manager シークレットに保存します。

```sh
./bursa confidential-space-workload \
  --listen :8080 \
  --audience "$WORKLOAD_AUDIENCE" \
  --kms-key "$KMS_KEY_RESOURCE" \
  --state-secret "projects/$PROJECT/secrets/$STATE_SECRET" \
  --tls-secret "projects/$PROJECT/secrets/$TLS_SECRET" \
  --wif-credentials /etc/bursa/wif.json \
  --client-ca-file /etc/bursa/signer-ca.crt \
  --require-hybrid-tls \
  --profile pool@mainnet --profile pool@preview
```

`--state-secret` は `--wrapped-key-file`、`--counter-bucket`、`--counter-object` と同時に指定できず、`--tls-secret` は `--tls-cert-file`、`--tls-key-file` と同時に指定できません。各プロファイルのカウンターは Cloud Storage のオブジェクトではなく、状態シークレット内のレコードになります。Bursa はどちらのシークレットも作成せず、このモードではプールのコールド鍵を生成しません。インポートで状態シークレットに鍵を書き込むまで、通常の起動は失敗します。`--require-hybrid-tls` は既定で無効です。有効にするとワークロードはTLS 1.3と `X25519MLKEM768` だけを使用し、従来の鍵交換しかサポートしないピアを拒否します。必要なTLS証明書または鍵がない設定も拒否します。クライアントCAとWorkload Identity Federationの設定は秘密情報ではないため、Bursaのイメージから派生したイメージに含めてください。権限と障害時の動作は [Confidential Space のカストディの永続化](/ja/guides/bursa/009-configuration-reference/#confidential-space-custody-persistence) を参照してください。

#### 既存のプールのコールド鍵をインポートする

空の状態シークレットに対して、ワークロードをインポートモードで一度起動します。

```sh
./bursa confidential-space-workload \
  --listen :8080 \
  --import \
  --import-authority-file /etc/bursa/import-authority.pub \
  --require-hybrid-tls \
  --audience "$WORKLOAD_AUDIENCE" \
  --kms-key "$KMS_KEY_RESOURCE" \
  --state-secret "projects/$PROJECT/secrets/$STATE_SECRET" \
  --tls-secret "projects/$PROJECT/secrets/$TLS_SECRET" \
  --wif-credentials /etc/bursa/wif.json \
  --client-ca-file /etc/bursa/signer-ca.crt
```

`--import` には `--state-secret` と `--import-authority-file` が必要で、`--profile` と `--create-profile-counter` は指定できません。プロファイルはインポートのリクエストで指定します。`--import-authority-file` にはEd25519またはML-DSA-65のプロビジョニング権限入力を指定します。この鍵は署名クライアントのTLSのIDとは別の鍵にする必要があります。インポートモードのワークロードはインポート用のルートだけを提供し、署名は行わず、インポートが1回成功すると終了します。

コールド鍵を保持するマシンでインポートクライアントを実行します。

```sh
./bursa confidential-space import \
  --address https://workload.example.internal:8080 \
  --tls-ca-file ca.pem \
  --tls-client-cert-file client.pem \
  --tls-client-key-file client-key.pem \
  --audience "$WORKLOAD_AUDIENCE" \
  --image-digest sha256:IMAGE_DIGEST \
  --kms-key "$KMS_KEY_RESOURCE" \
  --require-hybrid-tls \
  --signing-key-file pool-cold.skey \
  --vkey-file pool-cold.vkey \
  --authority-key-file import-authority.key \
  --profile pool@mainnet=8 --profile pool@preview=0
```

クライアントは、オーディエンスとイメージのダイジェストを含むワークロードのアテステーショントークンを検証してから、鍵をワークロード向けに封印して送信します。`--signing-key-file` には拡張されていない `StakePoolSigningKey_ed25519` ファイルを指定し、その鍵から `--vkey-file` の鍵が導出できる必要があります。`--authority-key-file` にはEd25519またはML-DSA-65のプロビジョニング権限入力を指定します。各 `--profile` は `NAME=NEXT` の形式で、`NEXT` はそのプロファイルが次に署名できる運用証明書の発行番号です。オンチェーンかどうかにかかわらずそのプロファイルで署名した最大の発行番号に1を加えた値とし、そのプロファイルのネットワークにおけるプールのオンチェーンのカウンターに1を加えた値を下回らないようにします。一度も発行していないプロファイルには `0` を指定します。先に以前の署名者での証明書の発行を停止してください。インポート後にワークロードが `NEXT` を修正することはできません。`--require-hybrid-tls` を指定すると、インポートクライアントはTLS 1.3とHTTPSを要求し、`X25519MLKEM768` だけを使用します。従来の鍵交換しかサポートしないピアやTLSを終端するプロキシ経由の接続を拒否します。このオプションは既定で無効です。

プロファイルごとに異なる鍵をインポートする場合は、両方の繰り返し指定可能な鍵フラグに、対応する `NAME=FILE` エントリを指定します。

```sh
./bursa confidential-space import \
  --address https://workload.example.internal:8080 \
  --tls-ca-file ca.pem \
  --tls-client-cert-file client.pem \
  --tls-client-key-file client-key.pem \
  --audience "$WORKLOAD_AUDIENCE" \
  --image-digest sha256:IMAGE_DIGEST \
  --kms-key "$KMS_KEY_RESOURCE" \
  --signing-key-file pool@mainnet=mainnet-cold.skey \
  --signing-key-file pool@preview=preview-cold.skey \
  --vkey-file pool@mainnet=mainnet-cold.vkey \
  --vkey-file pool@preview=preview-cold.vkey \
  --authority-key-file import-authority.key \
  --profile pool@mainnet=8 --profile pool@preview=0
```

共有鍵を使う場合は、プレーンなパスを `--signing-key-file` と `--vkey-file` にそれぞれ 1 つ指定します。プレーンなパスと `NAME=FILE` 形式は混在できません。`NAME=FILE` 形式では、各 `--profile` に対応するエントリを両方のフラグで 1 つずつ指定し、プロファイル間で異なる鍵を指定してください。同じ鍵を共有する場合はプレーンなパス形式を使用します。

インポート後は、`--import` を付けずにワークロードを起動します。マルチキー状態では、起動時の `--profile` の集合をインポート時のプロファイル集合と完全に一致させてください。プロファイルを省略した場合、欠落させた場合、または追加した場合、ワークロードは起動を拒否します。マルチキー状態を作成した後は、以前のリリースはその状態を使用できません。

### Nitro enclave

`bursa nitro enclave` では、プロビジョニング権限ファイルに加えて、`--signer-authority-file <file>` を指定する必要があります。2つの権限ファイルには、それぞれ別のプロビジョニング権限と署名者権限を指定してください。

```sh
./bursa nitro enclave \
  --server-cert-file /etc/bursa/nitro/server.pem \
  --server-key-file /etc/bursa/nitro/server-key.pem \
  --client-ca-file /etc/bursa/nitro/proxy-ca.pem \
  --provision-authority-file /etc/bursa/nitro/provision-authority.hex \
  --signer-authority-file /etc/bursa/nitro/signer-authority.hex \
  --profile pool-mainnet \
  --profile pool-preview \
  --require-hybrid-tls
```

プロビジョニング権限と署名者権限には、Ed25519またはML-DSA-65の権限入力を指定します。2つの権限は同じものにできません。`--profile` は最大8回まで繰り返し指定でき、検証済みのプロファイル名を使用します。プロファイルを設定すると、署名またはインベントリの各リクエストにいずれかのプロファイルを指定する必要があり、運用証明書のカウンターはプロファイルごとに分離されます。`--profile` を指定しない場合、エンクレーブはプロファイルなしで動作し、プロファイルなしのリクエストだけを受け付けます。再起動時はプロファイル設定と封印済みカウンター状態を一致させてください。`--require-hybrid-tls` は既定で無効です。有効にするとTLS 1.3と `X25519MLKEM768` だけを使用し、従来の鍵交換しかサポートしないピアを拒否します。必要なTLS証明書または鍵がない設定も拒否します。

### Nitro proxy

`bursa nitro proxy` の `--socket-mode` は、グループアクセス用に `0660` などを指定できます。Bursaは全ユーザーが書き込めるモードを拒否します。

```sh
./bursa nitro proxy \
  --enclave-cid "$ENCLAVE_CID" \
  --region "$AWS_REGION" \
  --secret-id "$NITRO_SECRET_ID" \
  --enclave-ca-file /etc/bursa/nitro/enclave-ca.pem \
  --client-cert-file /etc/bursa/nitro/proxy.pem \
  --client-key-file /etc/bursa/nitro/proxy-key.pem \
  --enclave-server-name "$ENCLAVE_SERVER_NAME" \
  --socket /run/bursa/nitro.sock --socket-mode 0660 \
  --require-hybrid-tls
```

`--require-hybrid-tls` は既定で無効です。有効にするとNitroのエンクレーブとプロキシはTLS 1.3と `X25519MLKEM768` だけを使用し、従来の鍵交換しかサポートしないピアやエンクレーブ接続前にTLSを終端するプロキシ経由の接続を拒否します。必要なTLS設定がない場合も起動を拒否します。

***

その他のBursaコマンドを探索

> **Bursaコマンドカテゴリ**
> 1. [wallet](#wallet) &nbsp; - Cardanoウォレットの管理に必要なウォレットおよびファイルを生成するコマンド
> 2. [api](#api)  &emsp;&nbsp;&nbsp; - APIを実行するコマンド
> 3. [kes-agent](#kes-agent) &emsp;&nbsp;&nbsp; - KESエージェントを実行するコマンド
> 4. [cert](../004-cert-commands)   &emsp;&nbsp; - 各種Cardano証明書を生成するコマンド
> 5. [hash](../005-hash-commands)  &nbsp;&nbsp;&nbsp; - Cardanoで使用される暗号ハッシュを生成するコマンド
> 6. [script](../006-script-commands) &nbsp;&nbsp; - マルチシグネチャ操作用のコマンド
> 7. [address](../007-address-commands) - Cardanoアドレスを操作するコマンド
> 8. [key](../008-key-commands)  &emsp;&nbsp;&nbsp; - ニーモニックから個別の鍵を導出するコマンド
> 9. [tx](#tx) - オフライントランザクション操作
> 10. [sign](#sign) - CIP-8/CIP-30メッセージの署名と検証
> 11. [signer](#signer) - リモート署名サービス

***


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
