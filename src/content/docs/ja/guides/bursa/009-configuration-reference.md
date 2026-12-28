---
title: 設定リファレンス
description: Bursa の kes-agent と従来の API のセキュリティに関する YAML と環境変数のリファレンス。
---
<a id="overview"></a>

## 概要

このガイドは Bursa の署名サービスと KES エージェントの設定を説明します。`signer.backends` は `pkcs11`、`nitro`、`confidential-space`、`armory`、`sops` の署名バックエンドに対応します。

<a id="load-a-configuration-file"></a>

## 設定ファイルの読み込み

`kes-agent` は `--config` で YAML ファイルを指定できます。フラグを省略した場合は `BURSA_CONFIG` からパスを読みます。どちらにもパスがない場合は YAML を使わず、環境変数と組み込みの既定値を読み込みます。環境変数は対応する YAML の値を上書きします。

```bash
bursa kes-agent --config /etc/bursa/config.yaml
```

コマンドは、どちらの Unix ソケットを開くよりも前に設定値を検証します。[リモートリスナー](#remote-listener)の設定は、Unix ソケットの後にそのリスナーを開くときに確認します。使い方は CLI ガイドの [API セクション](../003-commands#api)と [kes-agent セクション](../003-commands#kes-agent)を参照してください。

<a id="wallet-environment-variable"></a>

## ウォレットの環境変数

| 環境変数 | 既定値 | 動作 |
| --- | --- | --- |
| `BURSA_CONNECTOR` | `false` | dApp コネクターバックエンドを有効にします。 |
| `BURSA_LEAN` | `false` | 初回実行時にのみ、永続化する lean ノードの履歴期限切れ設定の初期値を指定します。未設定または真偽値として解釈できない場合は `false` です。永続化後は、この変数を設定、変更しても保存済みの選択を上書きしません。 |

<a id="history-expiry-api"></a>

## 履歴期限切れ API

アクセス制限のない履歴期限切れエンドポイントは、Bursa が永続化する lean ノード設定を読み取り、更新します。

<a id="get-the-history-expiry-setting"></a>

### 履歴期限切れ設定の取得

```http
GET /wallet/settings/history-expiry
```

応答は次の形式です。

```json
{ "enabled": boolean, "restart_required": boolean }
```

<a id="update-the-history-expiry-setting"></a>

### 履歴期限切れ設定の更新

```http
PUT /wallet/settings/history-expiry
```

必須の `enabled` フィールドを JSON の真偽値として送信します。

```json
{ "enabled": boolean }
```

不正な JSON または `enabled` のないリクエストには HTTP `400` を返します。更新成功時は `GET` と同じ `enabled` と `restart_required` の形式を返します。履歴期限切れ設定はノードの構築時に適用するため、稼働中のノードが永続化された設定をまだ反映しておらず再起動が必要な場合、`restart_required` は `true` になります。

<a id="configuration-reference"></a>

## 設定リファレンス

`signer.backends` にバックエンドを追加し、`type` に選択した種類を指定して、そのバックエンドに適用するフィールドを設定します。

| 設定パス | 用途 | 検証 |
| --- | --- | --- |
| `signer.backends[].type` | 署名バックエンドを選択します。 | `pkcs11`、`nitro`、`confidential-space`、`armory`、`sops` を指定します。 |
| `signer.backends[].address` | アテステーション付き署名バックエンドのエンドポイントです。 | `http://`、`https://`、`unix:///` のエンドポイントを指定します。 |
| `signer.backends[].profile` | Confidential Space、Nitro、または SOPS バックエンドをネットワークのプロファイルに結び付けます。 | 1〜32 文字で、英字、数字、`.`、`_`、`@`、`-` を使用します。Nitro では、エンクレーブが提供するプロファイルのいずれかを指定します。 |
| `signer.backends[].module` | `.so` ファイルを含む `PKCS#11` モジュールのパスです。 | 必須です。空の値は拒否されます。 |
| `signer.backends[].token_label` | ラベルでトークンまたはスロットを選択します。 | このフィールドまたは `slot` の少なくとも一方が必須です。 |
| `signer.backends[].slot` | スロット ID を明示して選択します。 | このフィールドまたは `token_label` の少なくとも一方が必須です。 |
| `signer.backends[].pin_env` | ユーザー PIN を格納する環境変数名です。 | 必須です。指定した環境変数に空でない値を設定します。平文の設定から PIN を読み取ることはありません。 |
| `signer.backends[].keys[]` | トークンオブジェクトの任意の許可リストです。 | 指定する場合、各項目に `name` と `type` が必要です。 |
| `signer.backends[].keys[].name` | トークンオブジェクトの `CKA_LABEL` と照合します。 | 各 `keys` 項目に必須です。 |
| `signer.backends[].keys[].type` | 一致するトークンオブジェクトに Cardano の鍵の種類を割り当てます。 | 各 `keys` 項目に必須です。`payment`、`stake`、`drep`、`cc-hot`、`cc-cold`、`pool`、`policy` を使用します。 |
| `signer.backends[].root_ca_file` | AWS Nitro Enclaves のルート証明書です。 | `nitro` で必須です。固定された AWS Nitro ルート証明書を使用します。 |
| `signer.backends[].pcrs` | 期待する Nitro PCR インデックスと 16 進数値の組です。 | `nitro` で必須です。PCR0 が存在し、0 以外である必要があります。 |
| `signer.backends[].host_key_file` | Nitro への署名要求を認可する署名者権限鍵ファイルです。 | `nitro` で必須です。所有者だけが読み取れるファイルを指定します。プロビジョニング権限鍵とは別の鍵を使用します。`ArmoryHostSigningKey_ed25519` または `ArmoryHostSigningKey_mldsa65` エンベロープを使用できます。 |
| `signer.backends[].require_hybrid_tls` | アテステーション付きバックエンドへの TLS 接続で、X25519MLKEM768 だけを許可します。 | `nitro`、`confidential-space`、`armory` でのみ使用できます。`https://` アドレスが必要です。その他のバックエンドでは `require_hybrid_tls applies only to nitro, confidential-space and armory backends` で拒否し、HTTPS 以外のアドレスでは `require_hybrid_tls needs an https enclave address` で拒否します。既定値は `false` です。 |
| `signer.backends[].audience` | Confidential Space アテステーショントークンに必要な audience です。 | `confidential-space` で必須です。 |
| `signer.backends[].image_digest` | 必要な Confidential Space コンテナイメージのダイジェストです。 | `confidential-space` で必須です。`sha256:` ダイジェストを使用します。 |
| `signer.backends[].jwks_url` | Confidential Space アテステーショントークンの署名鍵セットです。 | `confidential-space` で任意です。既定では Google の公開トークン署名セットを使用します。 |

プロファイルを指定したバックエンドは、要求の `profile` と一致する場合だけその要求を処理します。同じ鍵を複数のプロファイルで保持する場合も、各プロファイルのカウンター、ウォーターマーク、発行済み記録を別々に保持します。プロファイルを指定しない要求は、その鍵を保持するバックエンドが 1 つだけの場合に限り処理します。Nitro エンクレーブは起動時に指定した最大 8 個のプロファイルを提供し、Nitro バックエンドではそのいずれかを `profile` に指定できます。プロファイルなしで起動した Nitro は、プロファイルなしの要求だけを処理します。

`armory`、`confidential-space`、および `nitro` では、空でない `profile` を指定するとインベントリのアテステーション証拠がそのプロファイルに結び付きます。プロファイルを使用するプロデューサーと検証側は同時にアップグレードしてください。異なるプロファイルの証拠や従来のプロファイルなしの証拠を混在させると検証に失敗します。空の `profile` では従来のプロファイルなしの動作を使用します。プロファイルを設定した Nitro は、提供しているプロファイルを指定しないインベントリと要求を拒否します。

Nitro では `root_ca_file` と PCR の検証に加えて、`host_key_file` に署名者権限の秘密鍵を設定します。この鍵は所有者だけが読み取れるようにし、エンクレーブの測定済みイメージに登録する署名者権限公開鍵に対応させます。プロビジョニング権限は別の鍵であり、プロビジョニング専用に管理します。署名者権限鍵とプロビジョニング権限鍵には、32 バイトの Ed25519 または 1952 バイトの ML-DSA-65 公開鍵を使用できます。Nitro のプロビジョニング認可署名は Ed25519 では 64 バイト、ML-DSA-65 では 3309 バイトです。

### 署名サービスの JWT 認証

署名サービスで JWT を使用する場合は、次のいずれか 1 つの JWT 信頼元を設定します。

| 設定パス | 環境変数 | 用途 | 既定値または要件 |
| --- | --- | --- | --- |
| `signer.jwt_secret` | `SIGNER_JWT_SECRET` | HS256 で Bearer トークンを検証します。 | `signer.jwks_url` と同時に設定せず、32 バイト以上のシークレットを指定します。 |
| `signer.jwks_url` | `SIGNER_JWKS_URL` | JWKS エンドポイントの鍵で Bearer トークンを検証します。 | `signer.jwt_secret` と同時に設定しません。 |
| `signer.jwt_audience` | `SIGNER_JWT_AUDIENCE` | トークンの対象 audience を指定します。 | 空でない値を指定します。 |
| `signer.jwt_issuer` | `SIGNER_JWT_ISSUER` | トークンの issuer を制限します。 | 任意です。設定した場合はトークンの `iss` と一致させます。 |

`signer.jwt_secret` または `signer.jwks_url` のいずれかを設定した場合、`signer.jwt_audience` も必ず設定します。すべてのトークンは同じ値を `aud` クレームに含める必要があります。audience がない場合、または値が一致しない場合、起動または認証に失敗します。JWT を使用する場合、信頼元は `jwt_secret` と `jwks_url` のどちらか一方だけを設定します。

JWT の検証で問題が発生した場合は、トークンの各セグメントに CR または LF が含まれていないことを確認します。`MapClaims` の `exp: 0` は期限切れとして扱われます。`aud` が対応しない型の場合、検証は `ErrInvalidType` を返します。期限切れの診断には、期限からの経過時間も含まれます。

### Nitro の永続化

Nitro の署名プロキシには、稼働中に `secretsmanager:GetSecretValue`、`secretsmanager:DescribeSecret`、`secretsmanager:PutSecretValue` の権限が必要です。プロキシは署名ごとに封印したカウンター状態を保存します。保存に失敗すると後続の署名を停止し、再起動または再読み込みまで署名を再開しません。同じペイロードは保存済みカウンターで再試行できますが、同じカウンターの別のペイロードは拒否されます。

封印状態にはバージョンがあり、新しい状態を古いプロキシとエンクレーブの組み合わせで読み取ることはできません。ダウングレードする場合は、アップグレード前に保存した封印状態を含まないエンベロープだけの Secrets Manager のバージョンを復元してから、以前の組み合わせを起動します。

<a id="confidential-space-custody-persistence"></a>

### Confidential Space のカストディの永続化

`--state-secret` を指定すると、Confidential Space のワークロードはラップされたプール鍵と封印したカウンター状態を 1 つの Secret Manager シークレットにまとめて保存します。Bursa はシークレットを作成も削除もしないため、Bursa の外で作成してください。ワークロードの Workload Identity Federation プリンシパルには、そのシークレットに対してのみ `secretmanager.versions.access`、`secretmanager.versions.add`、`secretmanager.versions.list`、`secretmanager.versions.destroy` を付与し、ラップ鍵に対する Cloud KMS の暗号化と復号の権限も付与します。

ワークロードは起動時に一度だけシークレットを読み取り、以降は状態をメモリで管理します。起動時には結果整合性の `latest` エイリアスではなく、番号で最新のバージョンを読み取ります。最新のバージョンが無効化または破棄されている場合は、古いバージョンを読み込まずに起動を停止します。シークレットが存在しない場合、バージョンがない場合、ペイロードが空の場合も通常の起動を停止します。このモードではワークロードがプール鍵を生成することはありません。鍵を書き込むのは `--import` を指定した起動だけで、有効なバージョンのペイロードがすべて空で、無効化されたバージョンがないシークレットだけを受け付けます。

ワークロードは、ラップされた鍵のデータ暗号化キーから導出した鍵で各カウンターの記録を封印します。データ暗号化キーは Cloud KMS で復号します。記録はプール鍵、KMS 鍵の名前、プロファイルに結び付けられ、改ざんされた記録や別のプロファイルに移された記録があると起動を停止します。ワークロードは運用証明書を発行するたびに、証明書を返す前に新しいシークレットのバージョンを追加します。記録済みの `opcert-next` リクエストを繰り返した場合は何も書き込みません。書き込みの後、ワークロードは古い有効なバージョンを破棄します。破棄に失敗した場合はログに記録し、次の書き込みで再試行します。書き込みに失敗した場合は、ワークロードが再起動して最新のバージョンを読み込むまで後続の署名を停止します。

Secret Manager は条件付きでバージョンを追加できないため、1 つのシークレットにつき 1 つのワークロードだけを実行してください。再発行されたカウンターを拒否する権限を持つのはシークレットではなく `enforce` モードの署名者のウォーターマークであり、シークレットが古いバージョンに戻された後も同様です。`warn` モードや `off` モードでは何も拒否しません。既存のプール鍵について、シークレットを古いバージョンに戻したり削除したりしないでください。

`--tls-secret` を指定すると、ワークロードは別の Secret Manager シークレットから HTTPS 証明書を読み取ります。最新のバージョンには 1 つの PEM バンドルを保存します。リーフ証明書を先頭にした証明書チェーンと、ちょうど 1 つの鍵を含め、ブロックの間には空白以外を入れません。ワークロードは起動時に `latest` バージョンを一度だけ読み取るため、証明書のローテーションには新しいバージョンと再起動が必要です。最新のバージョンが無効化されている場合は、古いバージョンに戻らずに起動を停止します。`latest` エイリアスは結果整合性のため、新しいバージョンを追加した直後に再起動すると以前の証明書を読み込むことがあります。ワークロードが新しい証明書を提示していることを確認し、提示していない場合は再度再起動してください。バンドルが空の場合、PEM でない場合、別の種類のブロックを含む場合、鍵がリーフ証明書と一致しない場合も起動を停止します。ワークロードのプリンシパルには、そのシークレットに対する `secretmanager.versions.access` だけを付与してください。

プロファイルごとに鍵をインポートする場合、インポートした各プロファイルのプール鍵を `bursa-confidential-space-key/3` エンベロープに保存します。起動時に指定する `--profile` の集合は、インポート時の集合と完全に一致する必要があります。プロファイルを指定しなかった場合や、過不足がある場合は起動を拒否します。以前の Bursa リリースでは `/3` エンベロープを読み取れません。共有鍵をインポートした場合は、このエンベロープを使わずに複数のプロファイルを提供できます。インポートしていないプロファイルを追加するには、`--create-profile-counter` でそのプロファイルを指定します。

<a id="authorized-keys-request-signing"></a>

### authorized keys による要求署名

`signer.authorized_keys` は、要求への署名による認証を許可する公開鍵を登録します。各項目には `caller`、`algorithm`、`public_key_hex` を指定します。

| `algorithm` | `public_key_hex` | 署名サイズ |
| --- | --- | --- |
| `ed25519`（省略時の既定値） | 32 バイトの公開鍵を 16 進数で指定します。 | 64 バイト |
| `mldsa65` | FIPS 204 の ML-DSA-65 パック済み公開鍵 1952 バイトを 16 進数で指定します。 | 3309 バイト |

Ed25519 では、従来の `ed25519_pubkey_hex` を `public_key_hex` の代わりに使用できます。2 つの鍵フィールドは同時に指定せず、`ed25519_pubkey_hex` は `mldsa65` と併用できません。未対応のアルゴリズム、サイズが異なる鍵、または不正なエンコードは起動時に拒否します。ML-DSA-65 署名は空のコンテキスト文字列を使用し、要求本文を読み取る前に、呼び出し元のアルゴリズムに対応する署名サイズを検証します。

クライアントは `METHOD|PATH|HEX(SHA-256(body))|TIMESTAMP|NONCE` を署名し、`X-Bursa-Key`、`X-Bursa-Signature`、`X-Bursa-Timestamp`、`X-Bursa-Nonce` を送信します。`X-Bursa-Signature` は署名の小文字 16 進数表現で、Ed25519 では 64 バイト、ML-DSA-65 では 3309 バイトです。

<a id="wallet-storage-and-encryption"></a>

### ウォレットの保存と暗号化

次のフィールドでウォレットの永続化と SOPS 暗号化を設定します。

| 設定パス | 環境変数 | 用途 | 既定値または要件 |
| --- | --- | --- | --- |
| `storage.backend` | `STORAGE_BACKEND` | ウォレットのストレージバックエンドを選択します。 | AWS Secrets Manager または GCP Secret Manager を使用するには、`aws` または `gcp` を指定します。 |
| `google.project` | `GOOGLE_PROJECT` | GCP バックエンドで使用する、ウォレット秘密情報を含む Google Cloud プロジェクトを指定します。 | `storage.backend` が `gcp` の場合は必須です。 |
| `aws.secret_prefix` | `AWS_SECRET_PREFIX` | AWS Secrets Manager 内のウォレット秘密情報の接頭辞です。 | `storage.backend` が `aws` の場合は必須です。 |
| `google.secret_prefix` | `GCP_SECRET_PREFIX` | GCP Secret Manager 内のウォレット秘密情報の名前空間を指定します。 | `storage.backend` が `gcp` の場合に指定します。 |
| `aws.kms_key_arn` | `AWS_KMS_KEY_ARN` | SOPS 暗号化に使用する AWS KMS マスター鍵を選択します。 | AWS KMS が暗号鍵を提供する場合、SOPS のマスター鍵リソースの 1 つとして設定します。 |
| `age.recipients` | `AGE_RECIPIENTS` | SOPS 暗号化の age 受信者一覧です。 | カンマ区切りで指定します。 |
| `age.require_post_quantum` | `AGE_REQUIRE_POST_QUANTUM` | ポスト量子ハイブリッドではない age 受信者の使用を拒否します。 | 既定値は `false` です。`true` の場合、すべての受信者に `age1pq1...` を使用します。 |
| `storage.allow_unencrypted_wallet_storage` | `STORAGE_ALLOW_UNENCRYPTED_WALLET_STORAGE` | ウォレットを暗号化せずに保存することを許可します。 | SOPS マスター鍵なしのファイル保存、または SQLite 保存では明示的に有効にします。 |

GCP バックエンドでは、`google.secret_prefix` を必ず指定します。空または不正な値を指定した場合、Bursa は GCP バックエンドの初期化に失敗します。接頭辞とウォレット名には英字、数字、ハイフン、アンダースコアだけを使用し、ウォレット名は空にできません。接頭辞とウォレット名を連結した Secret Manager ID は 255 文字を超えないようにします。Bursa は設定した接頭辞の範囲だけでウォレットの一覧表示、読み込み、保存、削除を実行します。

SOPS 暗号化には、少なくとも 1 つのマスター鍵リソースの設定が必要です。不正な鍵リソースは暗号化の開始前に拒否されます。暗号化なしの保存を明示的に許可すると、ウォレットを暗号化せずに永続化できます。

ポスト量子ハイブリッドの受信者には `age1pq1...` を使用します。`age.require_post_quantum` が `false` または未設定の場合、`age1...` のような古典的な受信者も受け入れますが、Bursa は受信者ごとに警告をログに記録します。`age.require_post_quantum: true` または `AGE_REQUIRE_POST_QUANTUM=true` を設定すると、`age1pq1...` 以外の受信者をウォレットストレージ、SOPS 暗号化、KES ステージ済み鍵ストアで拒否します。拒否エラーは `age.require_post_quantum` と `AGE_REQUIRE_POST_QUANTUM` を示します。

<a id="build-requirements"></a>

## ビルド要件

ソースから Bursa をビルドするには Go `1.26.8` 以降が必要です。`PKCS#11` バックエンドには、さらに `CGO` と `pkcs11` ビルドタグが必要です。

`PKCS#11` バックエンドを含めるには `CGO` を有効にし、`pkcs11` ビルドタグでコンパイルします。このタグなしで設定からバックエンドを選択すると、直ちに次のエラーを返して失敗します。

```text
pkcs11 backend not compiled in (build with -tags pkcs11)
```

既定のビルドで `PKCS#11` のサポートが暗黙に有効になることはありません。

<a id="signing-constraints"></a>

## 署名の制約

`PKCS#11` バックエンドは秘密鍵をトークン上に保持し、トークンに `Ed25519` 署名の生成を要求します。`CIP-8` の `COSE` 署名はこのバックエンドに対応しません。`PKCS#11` 鍵を使用する `CIP-8` リクエストには `CodeUnsupported` を返します。

<a id="signer-startup-safety"></a>

## 署名サービスの起動時の安全性

`software`/`file` 署名バックエンドは、平文の秘密鍵をプロセスメモリに読み込みます。ローカルマシン以外で待ち受ける署名サービスでは、次の保護が適用されます。

| 設定パス | 環境変数 | 既定値 | 動作 |
| --- | --- | --- | --- |
| `signer.allow_insecure_file_backend` | `SIGNER_ALLOW_INSECURE_FILE_BACKEND` | `false` | `software`/`file` バックエンドを非ループバックの署名リスナーで明示的に許可します。 |
| `signer.listen_address` | `SIGNER_LISTEN_ADDRESS` | `""` | 署名リスナーがループバックを使用するかどうかを決めます。 |
| `signer.tls_cert_file` | `SIGNER_TLS_CERT_FILE` | `""` | リスナーが TLS を使用する場合の署名サービスの TLS 証明書を指定します。 |
| `signer.tls_key_file` | `SIGNER_TLS_KEY_FILE` | `""` | リスナーが TLS を使用する場合の署名サービスの TLS 秘密鍵を指定します。 |
| `signer.client_ca_cert` | `SIGNER_CLIENT_CA_CERT` | `""` | mTLS でクライアント証明書を検証する CA 証明書の PEM ファイルを指定します。TLS が必要です。 |
| `signer.require_client_cert` | `SIGNER_REQUIRE_CLIENT_CERT` | `false` | `true` の場合、すべての接続に検証済みクライアント証明書を必須にします。`false` の場合、証明書は任意です。 |
| `signer.require_cn_only_subject` | `SIGNER_REQUIRE_CN_ONLY_SUBJECT` | `false` | `true` の場合、CommonName を呼び出し元 ID に使用する証明書の subject に、空でない CommonName 1 つ以外の属性がないことを必須にします。`signer.client_ca_cert` が必要です。 |
| `signer.require_hybrid_tls` | `SIGNER_REQUIRE_HYBRID_TLS` | `false` | TLS リスナーで X25519MLKEM768 だけを許可します。`signer.tls_cert_file` と `signer.tls_key_file` が必要です。証明書または鍵がない場合は `signer.require_hybrid_tls requires signer.tls_cert_file and signer.tls_key_file` で拒否します。 |

署名サービスの TLS リスナーは TLS 1.3 を必要とします。既定では、TLS 1.3 クライアントが対応するハイブリッド鍵交換を優先し、対応しない場合は古典的な鍵交換を使用します。`signer.require_hybrid_tls: true` を設定すると X25519MLKEM768 だけを許可し、対応しないクライアントを拒否します。

`software`/`file` バックエンドを設定した場合、`signer.listen_address` がループバック以外で、`signer.allow_insecure_file_backend` が `true` でなければ、起動を拒否します。空の `signer.listen_address` は全インターフェイスを意味し、この検査ではループバック以外とみなします。ループバックリスナーまたは明示的な `true` の指定で起動できますが、このバックエンドの使用中は常に警告を出します。本番環境では、平文の鍵ではなく `Vault` や `SOPS` などの鍵保管バックエンドを使用してください。

署名サービスは、TLS 証明書、TLS 秘密鍵、クライアント CA ファイルの変更を次の TLS ハンドシェイクで読み込みます。完全なファイルを原子的に置き換えると、新しい接続だけが変更後の値を使用し、確立済みのセッションは中断しません。TLS 1.3 と HTTP/2 の動作は維持されます。証明書と鍵の完全な組み合わせを読み込めない場合、または CA の再読み込みに失敗した場合、署名サービスは直前に読み込めた証明書と鍵、または CA プールを使い続けます。

`signer.client_ca_cert` を設定すると、TLS ハンドシェイクでクライアント証明書を検証し、検証済みリーフ証明書から呼び出し元 ID を導出します。URI SAN があれば最初の URI SAN、なければ最初の DNS SAN、どちらもなければ subject の CommonName を使用します。未検証のピア証明書から ID を導出せず、そのような証明書は拒否します。`signer.require_client_cert: true` では検証済み証明書をすべての接続に要求し、`false` では証明書を提示しない接続が他の設定済み認証方式に進みます。mTLS の認証情報は、要求署名や JWT より優先されます。

署名サービスのクライアント CA ファイルは、完全な証明書ブロックをすべて検証します。完全な非証明書 PEM ブロックはスキップしますが、証明書ブロックが不完全、切り詰められている、または解析できない場合は CA ファイル全体を拒否します。`signer.require_cn_only_subject: true` を設定すると、CommonName をフォールバック ID として使用する証明書の subject に、空でない CommonName がちょうど 1 つあり、それ以外の属性がないことを要求します。

<a id="signer-watermark"></a>

## 署名のウォーターマーク

`signer.watermark` は、署名の安全性を守るウォーターマークと運用証明書の発行カウンターを保存します。`mem` はメモリに保持し、`file` は SQLite、`postgres` は複数の署名レプリカが共有できる永続的な PostgreSQL データベースに保存します。

| 設定パス | 用途 | 既定値または要件 |
| --- | --- | --- |
| `signer.watermark.type` | ウォーターマークストアを選択します。 | `mem`、`file`、`postgres` に対応します。 |
| `signer.watermark.path` | file ストアの SQLite データベースパスです。 | `signer.watermark.type` が `file` の場合は必須です。 |
| `signer.watermark.dsn` | PostgreSQL 接続文字列を直接指定します。 | `dsn_env` を設定していない場合の代替値です。 |
| `signer.watermark.dsn_env` | PostgreSQL 接続文字列を格納する環境変数名です。 | `dsn` より優先されます。指定した環境変数が空ならエラーです。`postgres` にはこの変数または `dsn` からの DSN が必須です。 |
| `signer.watermark.mode` | 運用証明書の発行カウンターの保護を制御します。 | 既定値は `enforce`。`off`、`warn`、`enforce` を指定できます。 |

`mem` ストアは `warn` または `off` でのみ有効です。`enforce` モードは永続化する `file` または `postgres` ストレージを必要とします。空または不明なモードは `enforce` として扱われるため、どちらの場合も `mem` では起動に失敗します。`postgres` ストアには `dsn` または `dsn_env` が必要です。

署名レプリカ間で同じ正規のウォーターマークとカウンター状態を共有する場合は、`postgres` を使用します。同じ鍵を保護するすべてのレプリカを、そのデータベースに接続してください。データベースのロールには、ウォーターマークのテーブル作成と読み書きの権限が必要です。認証情報はコミットする YAML に含めず、リモート接続にはデプロイ構成に適した検証付き TLS を設定してください。

```yaml
signer:
  watermark:
    type: postgres
    mode: enforce
    dsn_env: BURSA_SIGNER_WATERMARK_DSN
```

YAML にパスワードを埋め込まず、指定した環境変数から DSN を渡します。

```bash
export BURSA_SIGNER_WATERMARK_DSN='postgres://bursa@db.example.com:5432/bursa?sslmode=verify-full'
```

`mode` は、コールド鍵ごとに発行カウンターの保護を適用します。

- `enforce` では、各運用証明書の `issue_counter` が、そのコールド鍵の保存済み最大値より厳密に大きい必要があります。同じか小さい値は拒否されます。
- `warn` は、同じか小さいカウンターへの後退を記録してログ出力しますが、署名は返します。
- `off` は発行カウンターの保護を無効にします。

<a id="operational-certificate-signer-policy"></a>

## 運用証明書の署名ポリシー

`signer.keys[].allowed_requests` に `opcert` を追加すると、`type: opcert` の `POST /v1/sign` リクエストを許可します。鍵にポリシーがない場合、またはポリシーに `opcert` が含まれない場合は拒否します。

```yaml
signer:
  keys:
    - hash: "0000000000000000000000000000000000000000000000000000000000"
      allowed_requests:
        - opcert
```

呼び出し元に運用証明書の発行を許可する場合は、`signer.callers[].opcerts` でコールド鍵と、発行対象にできる KES 検証鍵または信頼する KES エージェントを個別に指定します。`opcerts[].key` は同じ呼び出し元の `keys` に含めます。`kes_vkeys` には対象のステージ済み KES 検証鍵の明示的な許可リストを指定し、`kes_agents` には信頼する KES エージェントのピンを指定します。各運用証明書の許可設定には `kes_vkeys` または `kes_agents` の少なくとも一方が必要です。

`kes_agents[].spki_sha256` は、アテステーション対象 KES エージェントの TLS 公開鍵の SPKI フィンガープリント (`server_spki_sha256`) であり、正確に 64 文字の 16 進数で指定します。`kes_agent.staged_key_attestation_key_file` を設定した場合は、`gen-staged-key` の出力にある `attestation_spki_sha256` を指定します。この形式でないピンは起動時に拒否します。`profile` は省略可能です。同じコールド鍵の許可設定に同じ SPKI ピンを重複して指定すると、`profile` の文字列が異なっていても起動時に拒否します。

```yaml
signer:
  callers:
    - subject: "caller-subject"
      keys:
        - "00000000000000000000000000000000000000000000000000000000"
      opcerts:
        - key: "00000000000000000000000000000000000000000000000000000000"
          kes_vkeys:
            - "1111111111111111111111111111111111111111111111111111111111111111"
          kes_agents:
            - spki_sha256: "2222222222222222222222222222222222222222222222222222222222222222"
              profile: "pool-a"
```

この許可は、`signer.callers[].keys` に記載したコールド鍵と、`kes_vkeys` に一覧した KES 検証鍵、または `kes_agents` の検証に成功した `attestation` に基づいて適用されます。

opcert の `SignRequest` には、`bursa kes-agent control gen-staged-key --attestation-out` で保存した JSON の `attestation` オブジェクトを含めることができます。認可には呼び出し元のコールド鍵の許可設定が必要であり、署名、要求された KES 検証鍵との完全一致、コールド鍵ハッシュ、設定済みエージェントの SPKI ピン、および設定した場合の `profile` を検証します。`attestation` が存在する場合、形式不正または検証不一致の attestation は、KES 検証鍵が `kes_vkeys` に含まれていても拒否します。`attestation` を含まない要求は `kes_vkeys` による許可経路を使用します。

`signer.require_mldsa65_staged_key_attestation: true`（`SIGNER_REQUIRE_MLDSA65_STAGED_KEY_ATTESTATION`）を設定すると、ステージ済み鍵の attestation に ML-DSA-65 署名を必須にします。古典的な attestation は HTTP `403` と、次の正確なメッセージで拒否します: `opcert attestation refused: attestation is not signed by an ML-DSA-65 key`。attestation がない要求は引き続き `kes_vkeys` の許可設定で判定します。既定値は `false` です。

<a id="metrics"></a>

## メトリクス

`metrics` は `/metrics` とヘルスエンドポイントのリスナーを設定します。

| 設定パス | 環境変数 | 用途 | 既定値または要件 |
| --- | --- | --- | --- |
| `metrics.address` | `METRICS_LISTEN_ADDRESS` | メトリクスリスナーが待ち受けるホストを指定します。 | 既定値は `127.0.0.1` です。空の値もループバックに割り当てます。明示したホスト名、IP アドレス、ワイルドカードアドレス、Pod のアドレスを使用できます。ポートを含むホスト値は拒否します。 |
| `metrics.port` | `METRICS_LISTEN_PORT` | メトリクスリスナーのポートを指定します。 | 既定値は `8081` です。`0` を指定するとメトリクスとヘルスエンドポイントを無効にします。 |

`kes-agent ready` はローカルの `/readyz` を確認します。メトリクスリスナーがワイルドカードアドレスにバインドされている場合、プローブは到達可能なローカルアドレスに置き換えます。それ以外の場合は設定したホストを使用します。このプローブは HTTP のプロキシ環境変数を使用しないため、Pod のアドレスを指定してもプロキシへ誤ってルーティングしません。`metrics.port` が `0` の場合、確認するエンドポイントはありません。

<a id="signer-health-endpoints"></a>

## 署名サービスのヘルスエンドポイント

`/healthz` は固定の生存性を示し、常に HTTP `200` を返します。

`/readyz` は、設定済みのウォーターマークストアの確認結果をバックグラウンドで更新し、そのキャッシュ結果を返します。プローブは 10 秒ごとに 1 回実行し、各プローブに 3 秒の上限を設けます。初期結果が保留中の場合、ストアに到達できない場合、またはプローブ結果が古くなった場合は HTTP `503` を返します。正常な最新結果があれば HTTP `200` を返します。メモリ内ストアには外部依存がなく、準備完了として HTTP `200` を返します。HTTP の `/readyz` リクエスト自体はウォーターマークデータベースへの書き込みを開始しません。

<a id="kes_agent"></a>

## `kes_agent`

`kes_agent` YAML キーにデーモンを設定します。各フィールドは、対応する `KESAGENT_*` 環境変数でも指定できます。ただし `kes_agent.profiles` と `kes_agent.store` は YAML からのみ読み込みます。

| YAML キー | 環境変数 | 用途 | 既定値または要件 |
| --- | --- | --- | --- |
| `kes_agent.mode` | `KESAGENT_MODE` | `serve-key` は現在の KES 署名鍵をプロデューサーに渡します。`sign` は鍵を渡さずにブロックヘッダーに署名します。 | `serve-key` または `sign` を指定します。 |
| `kes_agent.service_socket` | `KESAGENT_SERVICE_SOCKET` | ブロックプロデューサーを接続する Unix ソケットです。 | サービスソケットのパスを指定します。 |
| `kes_agent.control_socket` | `KESAGENT_CONTROL_SOCKET` | KES 鍵管理コマンドを実行する Unix ソケットです。 | `service_socket` と異なるパスを指定します。 |
| `kes_agent.service_socket_mode` | `KESAGENT_SERVICE_SOCKET_MODE` | サービスソケットの 8 進数権限モードです。異なるユーザー ID のプロデューサーにはグループアクセスを許可できます。 | 既定は `0600`。その他のユーザーに書き込みを許可してはいけません。 |
| `kes_agent.control_socket_mode` | `KESAGENT_CONTROL_SOCKET_MODE` | 制御ソケットの 8 進数権限モードです。 | 既定は `0600`。グループやその他のユーザーに書き込みを許可してはいけません。 |
| `kes_agent.cold_vkey_file` | `KESAGENT_COLD_VKEY_FILE` | `cardano-cli` テキストエンベロープ、生バイト、16 進数からプールのコールド検証鍵を読み込みます。 | このフィールドまたは `cold_vkey_hex` が必須です。 |
| `kes_agent.cold_vkey_hex` | `KESAGENT_COLD_VKEY_HEX` | プールのコールド検証鍵をインラインの 16 進数から読み込みます。 | このフィールドまたは `cold_vkey_file` が必須です。両方がある場合はインラインの 16 進数を使用します。 |
| `kes_agent.system_start` | `KESAGENT_SYSTEM_START` | Shelley ジェネシスの開始時刻です。 | RFC3339 のタイムスタンプを指定します。 |
| `kes_agent.network_magic` | `KESAGENT_NETWORK_MAGIC` | ネットワークスコープを識別する任意の `uint32` ネットワークマジックです。 | 省略可能です。`0` または未設定の場合は従来のスコープを維持します。0 以外の場合はネットワークスコープに `/magic=<n>` を追加します。 |
| `kes_agent.shelley_start_slot` | `KESAGENT_SHELLEY_START_SLOT` | Shelley 開始時点の絶対スロットです。 | `shelley_start_time` と組み合わせて、20 秒スロットの Byron 期を持つネットワークで指定します。 |
| `kes_agent.shelley_start_time` | `KESAGENT_SHELLEY_START_TIME` | `shelley_start_slot` に対応する時刻です。 | RFC3339 のタイムスタンプを指定します。 |
| `kes_agent.slot_length` | `KESAGENT_SLOT_LENGTH` | 1 スロットの実時間の長さを秒で指定します。 | 既定値は `1`。正の値が必要です。 |
| `kes_agent.slots_per_kes_period` | `KESAGENT_SLOTS_PER_KES_PERIOD` | 1 KES 期間のスロット数です。 | `0` より大きい値を指定します。 |
| `kes_agent.max_clock_skew` | `KESAGENT_MAX_CLOCK_SKEW` | ホストの時計より先に進んだヘッダーのスロットを許容する範囲です。 | Go の期間で指定します。既定値は `5s` です。 |
| `kes_agent.max_kes_evolutions` | `KESAGENT_MAX_KES_EVOLUTIONS` | 運用証明書の進化回数を制限します。 | 既定値は `62` です。 |
| `kes_agent.evolve_interval` | `KESAGENT_EVOLVE_INTERVAL` | スケジューラーの間隔を `1m` などの Go の期間で指定します。 | 既定値は `1m`。Go の期間を指定します。 |
| `kes_agent.guard_file` | `KESAGENT_GUARD_FILE` | 単調増加する KES 期間ガードを永続的なパスに保存します。 | 永続的なパスを指定します。[共有ストア](#shared-store)では設定しないでください。 |
| `kes_agent.staged_key_attestation_key_file` | `KESAGENT_STAGED_KEY_ATTESTATION_KEY_FILE` | `sign` モードでステージ済み鍵の attestation に使用する ML-DSA-65 の 32 バイト seed ファイルです。 | 省略可能です。64 文字の 16 進数を含む所有者専用ファイルを指定します。`sign` モードでのみ使用できます。設定すると、署名者は `attestation_spki_sha256` をピン留めします。 |
| `kes_agent.require_staged_key_attestation_key` | `KESAGENT_REQUIRE_STAGED_KEY_ATTESTATION_KEY` | ステージ済み鍵の attestation に ML-DSA-65 seed ファイルを必須にします。 | 既定値は `false` です。`sign` モードでファイルがない場合は `kes_agent.require_staged_key_attestation_key requires kes_agent.staged_key_attestation_key_file` で起動を拒否し、`serve-key` モードでは `kes_agent.require_staged_key_attestation_key requires sign mode` で拒否します。 |

<a id="sign-mode-header-validation"></a>

### `sign` モードのヘッダー本文

`kes_agent.mode: sign` は、`message` として次の CBOR ヘッダー本文を受け付けます。

- Praos（Babbage/Conway）形式: トップレベルに正確に 10 フィールド
- ネイティブ Dijkstra 形式: トップレベルに正確に 12 フィールド

`message` はタグなしの CBOR で、本文全体を 1 つだけ含み、末尾に追加バイトを含めない必要があります。トップレベルのフィールド数が 10 または 12 以外の場合（サイズの大きい配列を含む）、タグ付き CBOR の場合、本文が不正な場合、または Dijkstra の `leios_announcement` に含まれる announcement size の CBOR ワイヤー型が符号なし整数でない場合、エージェントは要求を拒否します。これらの拒否は、プロファイルへのルーティング、ガード処理、認証処理より前に行われます。

エージェントは要求を拒否すると、KES 期間の下限も署名済みスロットのガードも変更しません。エージェントはプロファイルのルーティングにも、署名時と同じ厳密な検証を適用します。エージェントは要求を受け入れた場合も、再エンコードした本文ではなく、元の要求に含まれる `message` のバイト列に署名します。厳密な本文検証の後も、エージェントは通常の期間、issuer、運用証明書、スロットのチェックを適用します。

ソケットの接続方法とコマンドについては、[CLI ガイドの `kes-agent` セクション](../003-commands#kes-agent)を参照してください。ワイヤープロトコルの詳細は、[KES エージェントのプロトコル仕様（英語）](https://github.com/blinklabs-io/bursa/blob/main/docs/signer/kes-agent-protocol.md)を参照してください。

サービスソケットと制御ソケットには異なるパスが必要です。8 進数の権限モードを指定でき、両方の既定値は所有者のみの `0600` です。異なるユーザー ID で動くプロデューサーのため、サービスソケットにはグループアクセスを許可できますが、その他のユーザーに書き込みは許可できません。制御ソケットは KES 鍵のインストールや削除を受け付けるため、書き込みは所有者のみに制限する必要があります。

[`kes_agent.profiles`](#profiles) を設定しない場合、これらの単一プール用フィールドは `default` という名前の 1 つのプロファイルになります。このとき `cold_vkey_file` または `cold_vkey_hex` のいずれかから、32 バイトのコールド検証鍵が必要です。`network_magic` は省略可能で、実行時の `default` プロファイルを識別し、共有ガードおよび共有鍵ストアのスコープを決定します。`KESAGENT_NETWORK_MAGIC` はこの単一プールの `default` プロファイルに対応します。起動には、RFC3339 形式の `system_start`、正の `slot_length`、0 以外の `slots_per_kes_period`、および[共有ストア](#shared-store)を設定しない場合は永続的な `guard_file` のパスも必要です。

共有ストアがない場合、`kes_agent.guard_file` が空だと KES エージェントは起動を拒否します。期間ガードは認可した最大の KES 期間を永続化し、再起動後に復元して、期間のロールバックを拒否します。このガードをメモリ内で代替する機能はありません。

```yaml
kes_agent:
  mode: sign
  service_socket: /run/bursa/kes-agent.sock
  control_socket: /run/bursa/kes-agent-control.sock
  service_socket_mode: "0660"
  control_socket_mode: "0600"
  cold_vkey_file: /etc/bursa/pool-cold.vkey
  system_start: "2022-03-31T00:00:00Z"
  network_magic: 42
  slot_length: 1
  slots_per_kes_period: 129600
  max_kes_evolutions: 62
  evolve_interval: 1m
  guard_file: /var/lib/bursa/kes-period.guard
```

<a id="remote-listener"></a>

### リモートリスナー

別のホストのブロックプロデューサーに TCP で `sign` モードを提供するには、`kes_agent.attested_listen_address` を設定します。エージェントは引き続き Unix ソケットも提供します。リスナーは既定で TLS を使用します。これらのキーは、ソケットの設定とともに `kes_agent` ブロックに追加します。

| YAML キー | 環境変数 | 用途 | 既定値または要件 |
| --- | --- | --- | --- |
| `kes_agent.attested_listen_address` | `KESAGENT_ATTESTED_LISTEN_ADDRESS` | `:7000` などの TCP アドレスで、リモートのプロデューサーに `sign` モードを提供します。 | 省略可能。未設定の場合は Unix ソケットのみを提供します。`kes_agent.mode` に `sign` が必要です。 |
| `kes_agent.attested_tls_cert_file` | `KESAGENT_ATTESTED_TLS_CERT_FILE` | リモートリスナーで、このファイルのサーバー TLS 証明書を提示します。 | `attested_plaintext` が `true` でない限り、`attested_tls_key_file` とともに必須です。 |
| `kes_agent.attested_tls_key_file` | `KESAGENT_ATTESTED_TLS_KEY_FILE` | リモートリスナーで、このファイルのサーバー TLS 秘密鍵を使用します。 | `attested_plaintext` が `true` でない限り、`attested_tls_cert_file` とともに必須です。Unix では、グループやその他のユーザーにアクセスを許可する鍵ファイルを拒否します。 |
| `kes_agent.attested_client_ca_file` | `KESAGENT_ATTESTED_CLIENT_CA_FILE` | この PEM ファイルの CA 証明書で、プロデューサーのクライアント証明書を検証します。 | 省略可能。設定した場合、すべての接続はこの CA が検証するクライアント証明書を提示する必要があります。未設定の場合、リスナーはクライアント証明書を要求しません。ファイルには少なくとも 1 つの証明書が必要です。 |
| `kes_agent.attested_plaintext` | `KESAGENT_ATTESTED_PLAINTEXT` | リモートリスナーを TLS ではなく平文の TCP で提供します。 | 既定値は `false`。`true` の場合、`attested_tls_cert_file`、`attested_tls_key_file`、`attested_client_ca_file` は設定しないでください。 |
| `kes_agent.attested_require_hybrid_tls` | `KESAGENT_ATTESTED_REQUIRE_HYBRID_TLS` | リモート TLS リスナーで X25519MLKEM768 だけを許可します。 | 既定値は `false`。`attested_listen_address`、TLS 証明書、TLS 鍵が必要です。`attested_plaintext` との併用は `kes_agent.attested_require_hybrid_tls cannot be combined with attested_plaintext` で拒否し、アドレスがない場合は `kes_agent.attested_require_hybrid_tls requires kes_agent.attested_listen_address` で拒否します。TLS 1.3 が必要です。 |
| `kes_agent.control_client_spki_sha256` | `KESAGENT_CONTROL_CLIENT_SPKI_SHA256` | 単一プロファイルのリモート制御セッションを許可するクライアント証明書の SubjectPublicKeyInfo の SHA-256 ダイジェスト一覧です。 | 各値は 64 文字の 16 進数で指定します。`attested_listen_address`、`attested_client_ca_file`、TLS を使用するリスナーが必要です。`attested_plaintext` とは併用できません。 |
| `kes_agent.sign_client_spki_sha256` | `KESAGENT_SIGN_CLIENT_SPKI_SHA256` | 単一プロファイルのリモート署名セッションを許可するクライアント証明書の SubjectPublicKeyInfo の SHA-256 ダイジェスト一覧です。 | 各値は 64 文字の 16 進数で指定します。`attested_listen_address`、`attested_client_ca_file`、TLS を使用するリスナーが必要です。`attested_plaintext` とは併用できません。 |
| `kes_agent.control_client_common_names` | `KESAGENT_CONTROL_CLIENT_COMMON_NAMES` | 検証済みクライアント証明書の CommonName で、単一プロファイルのリモート制御セッションを許可します。 | `attested_client_ca_file` による検証、TLS リスナー、`attested_plaintext: false` が必要です。値の前後の空白を削除して完全一致で照合します。`profiles` を設定する場合は各プロファイルに設定します。 |
| `kes_agent.sign_client_common_names` | `KESAGENT_SIGN_CLIENT_COMMON_NAMES` | 検証済みクライアント証明書の CommonName で、単一プロファイルのリモート署名セッションを許可します。 | `attested_client_ca_file` による検証、TLS リスナー、`attested_plaintext: false` が必要です。値の前後の空白を削除して完全一致で照合します。`profiles` を設定する場合は各プロファイルに設定します。 |
| `kes_agent.attestation_provider` | `KESAGENT_ATTESTATION_PROVIDER` | プロデューサーが使用する必要がある構成証明の検証方式を指定します。 | `attested_listen_address` を設定した場合は必須です。`none` プロバイダーは構成証明のエビデンスを送りません。 |
| `kes_agent.attester_address` | `KESAGENT_ATTESTER_ADDRESS` | 保護されたワークロード内で、ナンスに結び付いたエビデンスを生成する構成証明アダプターに接続します。 | `none` 以外のすべてのプロバイダーで必須です。`none` では指定すると拒否されます。`https://` URL、ループバックの `http://` URL、または `unix://` ソケット URL を指定します。 |

TLS を使う場合、リスナーには TLS 1.3 と証明書および鍵が必要です。通常は相手が対応するハイブリッドまたは古典的な鍵交換を選択します。`attested_require_hybrid_tls: true` を設定すると、X25519MLKEM768 だけを提供し、対応しないクライアントを拒否します。TLS 終端プロキシをリスナーの前に置くと、この設定の強制は機能しません。

エージェントは各 TLS ハンドシェイクで、`attested_tls_cert_file`、`attested_tls_key_file`、`attested_client_ca_file` の変更を確認します。完全なファイルを原子的に置き換えると、新しいハンドシェイクだけが変更後の証明書、鍵、CA プールを使用し、確立済みのセッションは中断しません。証明書と鍵を一緒に読み込めない場合は、直前に一緒に読み込めた証明書と鍵を使い続けます。CA の再読み込みに失敗した場合は、直前に読み込めた CA プールを使い続けます。KES エージェントの CA ファイルは厳密に解析され、すべての PEM ブロックが証明書として解析できる必要があります。不完全、切り詰められている、解析できない、証明書でないブロック、または末尾に不完全な PEM データがある場合、ファイル全体を拒否します。

起動時に、エージェントは提供する証明書の公開鍵の SHA-256 フィンガープリントを `server_spki_sha256` としてログに出力します。プロデューサーはこの値をピン留めできます。`staged_key_attestation_key_file` を設定しない場合、アクティブな attested リスナーの TLS 鍵がステージ済み鍵の attestation に署名し、TLS 鍵のローテーションに合わせて attestation の ID も変わります。この場合は `server_spki_sha256` を使用します。設定した場合は、ステージ済み鍵の attestation に TLS 鍵ではなく ML-DSA-65 鍵を使用し、`gen-staged-key` の出力に `attestation_spki_sha256` を表示します。この値は専用鍵の ID としてピン留めします。`attested_plaintext` の場合、エージェントはリモートのピアを認証しません。リモートリスナーの設定が無効な場合、Bursa は起動時に終了します。

`control_client_spki_sha256`、`sign_client_spki_sha256`、`control_client_common_names`、`sign_client_common_names` は別々の許可リストです。各ロールは、検証済みクライアント証明書の SPKI ピンまたは CommonName のどちらかが一致した場合に許可します。CommonName は大文字と小文字を区別して照合し、リスト項目の前後の空白を削除します。空の項目は起動時に拒否します。CommonName を使用する証明書の subject には、空でない CommonName がちょうど 1 つあり、その他の属性があってはいけません。SAN は照合に使用しません。これらの許可リストには `attested_client_ca_file` による検証済み証明書が必要であり、未検証の証明書や平文 TCP セッションは許可しません。制御ロールはリモート制御の許可だけを与え、署名ロールはリモート署名の許可だけを与えます。リモート制御で使用できるコマンドは `info`、`gen-staged-key`、`install-key` だけです。`drop-key` はリモートでは拒否し、ローカルの制御ソケットだけで使用できます。

```yaml
kes_agent:
  mode: sign
  attested_listen_address: ":7000"
  attested_tls_cert_file: /etc/bursa/kes-agent/tls.crt
  attested_tls_key_file: /etc/bursa/kes-agent/tls.key
  attested_client_ca_file: /etc/bursa/kes-agent/client-ca.crt
  attestation_provider: none
```

<a id="profiles"></a>

### プロファイル

1 つのエージェントで、1 つまたは複数のネットワーク上の複数のプールを提供するには、`kes_agent.profiles` を設定します。各エントリは 1 つのネットワーク上の 1 つのプールです。プロファイルは YAML でのみ設定します。

| 設定パス | 用途 | 既定値または要件 |
| --- | --- | --- |
| `kes_agent.profiles[].name` | プロファイルの名前です。 | 必須で、一意である必要があります。英字または数字で始まる、1 から 64 文字の英字、数字、`.`、`_`、`-` を使用します。 |
| `kes_agent.profiles[].cold_vkey_file` | `cardano-cli` テキストエンベロープ、生バイト、16 進数からプールのコールド検証鍵を読み込みます。 | このフィールドまたは `cold_vkey_hex` が必須です。 |
| `kes_agent.profiles[].cold_vkey_hex` | プールのコールド検証鍵をインラインの 16 進数から読み込みます。 | このフィールドまたは `cold_vkey_file` が必須です。両方がある場合はインラインの 16 進数を使用します。 |
| `kes_agent.profiles[].system_start` | Shelley ジェネシスの開始時刻です。 | 必須。RFC3339 のタイムスタンプを指定します。 |
| `kes_agent.profiles[].network_magic` | 任意の `uint32` ネットワークマジックです。同じコールド検証鍵と `system_start` を持つプロファイルを区別します。 | 省略可能です。`0` または未設定の場合は従来のスコープを使用します。 |
| `kes_agent.profiles[].shelley_start_slot` | 最初の Shelley スロットです。 | Byron 期により長いスロットを使っていたネットワークでは `shelley_start_time` とともに設定します。例として mainnet は `4492800`、preprod は `86400` です。未設定の場合、`system_start` から `slot_length` でスロットを数えます。 |
| `kes_agent.profiles[].shelley_start_time` | 最初の Shelley スロットの時刻です。 | `shelley_start_slot` とともに RFC3339 のタイムスタンプで設定します。例として mainnet は `2020-07-29T21:44:51Z`、preprod は `2022-06-21T00:00:00Z` です。 |
| `kes_agent.profiles[].slot_length` | 1 スロットの実時間の長さを秒で指定します。 | 既定値は `1`。正の値が必要です。 |
| `kes_agent.profiles[].slots_per_kes_period` | 1 KES 期間のスロット数です。 | `0` より大きい値を指定します。 |
| `kes_agent.profiles[].max_kes_evolutions` | 運用証明書の進化回数を制限します。 | 既定値は `62` です。 |
| `kes_agent.profiles[].max_clock_skew` | `sign` が拒否するまでに、ヘッダーのスロットがエージェントの時計より先行できる幅です。 | 既定値は `5s`。正の Go の期間を指定します。 |
| `kes_agent.profiles[].guard_file` | プロファイルの単調増加する KES 期間ガードを、この永続的なパスに保存します。 | 既定のファイルストアでは必須です。[共有ストア](#shared-store)では設定しないでください。プロファイルごとに別のファイルが必要です。 |
| `kes_agent.profiles[].control_client_common_names` | このプロファイルのリモート制御セッションを許可する、検証済みクライアント証明書の CommonName 一覧です。 | `attested_client_ca_file` による検証、TLS リスナー、`attested_plaintext: false` が必要です。前後の空白を削除して完全一致で照合し、空の項目は拒否します。SPKI 許可リストと併用できます。 |
| `kes_agent.profiles[].sign_client_common_names` | このプロファイルのリモート署名セッションを許可する、検証済みクライアント証明書の CommonName 一覧です。 | `attested_client_ca_file` による検証、TLS リスナー、`attested_plaintext: false` が必要です。前後の空白を削除して完全一致で照合し、空の項目は拒否します。SPKI 許可リストと併用できます。 |
| `kes_agent.profiles[].control_client_spki_sha256` | このプロファイルのリモート制御セッションを許可するクライアント証明書の SubjectPublicKeyInfo の SHA-256 ダイジェスト一覧です。 | 各値は 64 文字の 16 進数で指定します。`attested_listen_address`、`attested_client_ca_file`、TLS を使用するリスナーが必要です。`attested_plaintext` とは併用できません。 |
| `kes_agent.profiles[].sign_client_spki_sha256` | このプロファイルのリモート署名セッションを許可するクライアント証明書の SubjectPublicKeyInfo の SHA-256 ダイジェスト一覧です。 | 各値は 64 文字の 16 進数で指定します。`attested_listen_address`、`attested_client_ca_file`、TLS を使用するリスナーが必要です。`attested_plaintext` とは併用できません。 |

`profiles` を設定する場合、トップレベルの単一プール用フィールド `cold_vkey_file`、`cold_vkey_hex`、`system_start`、`network_magic`、`shelley_start_slot`、`shelley_start_time`、`slots_per_kes_period`、`max_clock_skew`、`guard_file`、`control_client_spki_sha256`、`sign_client_spki_sha256`、`control_client_common_names`、`sign_client_common_names` は設定しないでください。`slot_length` と `max_kes_evolutions` は既定値の `1` と `62` のままにします。これらのトップレベルのフィールドを設定すると、Bursa は起動を拒否し、各プロファイルで設定するよう求めます。`network_magic` を使用する場合は、各プロファイルの `kes_agent.profiles[].network_magic` に設定します。

2 つのプロファイルが同じガードファイル (シンボリックリンクやハードリンクで到達する同じファイルを含む) を共有する場合、Bursa は起動を拒否します。同じコールド検証鍵と同じ `system_start` を持つプロファイルでも、異なる 0 以外の `network_magic` を使用すれば共存できます。同じ `network_magic` を使用する場合は、両方が `0` または未設定の場合を含めて同じスコープ値となり、重複扱いになり、Bursa は起動を拒否します。同じプロファイル ID を提供するすべてのレプリカは、同じ `network_magic` を使用する必要があります。1 つのコールド鍵で複数のネットワークを提供でき、異なる `system_start` または異なる 0 以外の `network_magic` で区別します。`serve-key` モードはプロファイルを 1 つだけ受け付けます。複数のプールは `sign` モードで提供します。

```yaml
kes_agent:
  mode: sign
  service_socket: /run/bursa/kes-agent.sock
  control_socket: /run/bursa/kes-agent-control.sock
  profiles:
    - name: pool-a
      cold_vkey_file: /etc/bursa/pool-a-cold.vkey
      system_start: "2022-10-25T00:00:00Z"
      network_magic: 1
      slots_per_kes_period: 129600
      guard_file: /var/lib/bursa/pool-a.guard
    - name: pool-b
      cold_vkey_file: /etc/bursa/pool-b-cold.vkey
      system_start: "2022-10-25T00:00:00Z"
      network_magic: 2
      slots_per_kes_period: 129600
      guard_file: /var/lib/bursa/pool-b.guard
```

<a id="shared-store"></a>

### 共有ストア

各プロファイルの KES 期間の下限と署名済みスロットの記録をガードファイルではなく PostgreSQL データベースまたは SQLite ファイルに保存するには、`kes_agent.store` を設定します。PostgreSQL ストアは複数のエージェントレプリカで共有でき、SQLite ストアは 1 台のホストで 1 つのエージェントが使用します。ストアは単一プールの `default` プロファイルにも `profiles` にも適用されます。ストアは YAML でのみ設定します。

| 設定パス | 用途 | 既定値または要件 |
| --- | --- | --- |
| `kes_agent.store.type` | 各プロファイルのスロットガードの保存先を選択します。 | 既定値は `file` で、各プロファイルの `guard_file` を使用します。共有の PostgreSQL データベースを使うには `postgres`、単一ホストの SQLite ファイルを使うには `sqlite` を設定します。その他の値は拒否されます。 |
| `kes_agent.store.path` | SQLite データベースファイルのパスです。 | `type` が `sqlite` の場合は必須です。実際のファイルシステムパスを指定します。`:memory:`、`file:` で始まる URI、`?` を含むパスは拒否されます。 |
| `kes_agent.store.dsn_env` | PostgreSQL 接続文字列を含む環境変数の名前です。 | `type` が `postgres` の場合は必須で、指定した変数は空でない値を含む必要があります。`file` と `sqlite` のストアでは拒否されます。ループバック以外のデータベースホストには `sslmode=verify-full` が必要です。 |
| `kes_agent.store.age_recipients` | エージェントが各ステージ済み KES 署名鍵をストアに保存する前に、age で封印する宛先の一覧です。 | `age_identity_file` と必ず組み合わせ、`type` が `postgres` または `sqlite` の場合に設定します。 |
| `kes_agent.store.age_identity_file` | 各レプリカまたはエージェントがインストール済みの KES 鍵の封印を解くために使う age アイデンティティのファイルです。 | `age_recipients` と必ず組み合わせ、`type` が `postgres` または `sqlite` の場合に設定します。Unix では、グループやその他のユーザーにアクセスを許可するファイルを拒否します。 |
| `kes_agent.store.key_poll_interval` | 各レプリカまたはエージェントが新しくインストールされた鍵をストアで確認する間隔です。 | 既定値は `10s`。正の Go の期間を指定します。`age_recipients` と `age_identity_file` が必要です。 |

`postgres` または `sqlite` ストアでは、トップレベルとすべてのプロファイルで `guard_file` を設定しないでください。共有ストアと並べてガードファイルを設定すると、Bursa は無視せずに起動を拒否します。

SQLite ストアでは、Bursa はデータベースファイルを作成し、所有者だけがアクセスできる状態にします。起動時には、アクセス権限が安全でない既存ファイル、シンボリックリンク、通常のファイルではないファイル（FIFO を含む）を拒否します。隣接する既存の `-wal`、`-shm`、`-journal` ファイルも同じ検査を受け、安全でない場合は起動を拒否します。

SQLite は 1 台のホストで 1 つのエージェントを実行するために使用します。2 つ目の独立したエージェントを別のホストで実行するために SQLite ファイルをコピーしないでください。複数のレプリカでストレージを共有する場合は PostgreSQL ストアを使用します。SQLite ファイルは、`age_recipients` と `age_identity_file` のペアがない場合はガードだけを保持します。ペアを設定した場合は封印したインストール済み KES 鍵も保持し、再起動後にファイルから鍵を読み込みます。

共有ストアへの鍵の同時インストールは直列化されます。PostgreSQL または SQLite の共有ストアで `drop-key` を実行すると、`active` はインストール済み記録を、`staged` はステージ済み記録を、`all` は両方を削除します。削除後、他のレプリカは次回の同期でその鍵の提供を停止し、再起動しても削除した鍵を読み込みません。共有ストアの削除に失敗した場合は、エージェントがローカルの鍵を消去してエラーを返すため、ストアが復旧した後に `drop-key` を再実行します。

`age_recipients` と `age_identity_file` がない場合、各レプリカまたはエージェントは自身の KES 鍵をメモリ内にのみ保持し、ストアはスロットガードのみを保存します。設定した場合、エージェントはステージ済みの鍵を `age_recipients` 宛てに age で封印してストアに保存し、各レプリカまたはエージェントは `age_identity_file` のアイデンティティでインストール済みの鍵の封印を解きます。

`network_magic` は、各プロファイルの KES 期間の下限、署名済みスロットの記録、および任意で保存する共有 KES 鍵をネットワークスコープごとに分離します。`0` または未設定の場合は従来のスコープを使用するため、既存の共有ストア記録を引き続き使用できます。既存の共有ストア記録があるプロファイルに値を追加または変更するとスコープが変わり、Bursa は新しい空の記録領域を使用します。その場合、以前の署名済みスロットの記録、期間の下限、共有 KES 鍵を再利用できません。

```yaml
kes_agent:
  mode: sign
  service_socket: /run/bursa/kes-agent.sock
  control_socket: /run/bursa/kes-agent-control.sock
  profiles:
    - name: pool-a
      cold_vkey_file: /etc/bursa/pool-a-cold.vkey
      system_start: "2022-10-25T00:00:00Z"
      slots_per_kes_period: 129600
  store:
    type: postgres
    dsn_env: BURSA_KES_AGENT_STORE_DSN
    age_recipients:
       - age1pq1...
    age_identity_file: /etc/bursa/kes-agent/age-identity.txt
    key_poll_interval: 10s
```

SQLite を単一ホストのエージェントで使用する場合は、必須の `path` を設定します。KES 鍵を再起動後も保持するには、`age_recipients` と `age_identity_file` を追加します。

```yaml
kes_agent:
  mode: sign
  service_socket: /run/bursa/kes-agent.sock
  control_socket: /run/bursa/kes-agent-control.sock
  profiles:
    - name: pool-a
      cold_vkey_file: /etc/bursa/pool-a-cold.vkey
      system_start: "2022-10-25T00:00:00Z"
      slots_per_kes_period: 129600
  store:
    type: sqlite
    path: /var/lib/bursa/kes-agent/agent.db
    age_recipients:
       - age1pq1...
    age_identity_file: /etc/bursa/kes-agent/age-identity.txt
```

DSN は、YAML ファイルにパスワードを埋め込まず、指定した環境変数で渡してください。

<a id="migrate-socket-permissions"></a>

### ソケット権限の移行

従来の `kes_agent.socket_mode` を、`kes_agent.service_socket_mode` と `kes_agent.control_socket_mode` の両方に置き換えます。古いキーは無効です。制御ソケットは `0600` のままにし、プロデューサーにグループアクセスが必要な場合はサービスソケットだけを広げてください。

<a id="legacy-api-security"></a>

## 従来の API のセキュリティ

従来の API は `api` YAML キーに設定します。

| YAML キー | 環境変数 | 用途 | 既定値または要件 |
| --- | --- | --- | --- |
| `api.tls_cert_file` | `API_TLS_CERT_FILE` | このファイルのサーバー TLS 証明書を提示します。 | 非ループバックのリスナーでは必須です。 |
| `api.tls_key_file` | `API_TLS_KEY_FILE` | このファイルのサーバー TLS 秘密鍵を使用します。 | 非ループバックのリスナーでは必須です。 |
| `api.require_hybrid_tls` | `API_REQUIRE_HYBRID_TLS` | API の TLS リスナーで X25519MLKEM768 だけを許可します。 | 既定値は `false`。`api.tls_cert_file` と `api.tls_key_file` が必要で、ない場合は `api.require_hybrid_tls needs api.tls_cert_file and api.tls_key_file` で拒否します。 |
| `api.jwt_secret` | `API_JWT_SECRET` | HS256 シークレットで Bearer トークンを認証します。 | `api.jwks_url` の代わりに使用し、32 バイト以上を指定します。 |
| `api.jwks_url` | `API_JWKS_URL` | JWKS エンドポイントで Bearer トークンを認証します。 | `api.jwt_secret` の代わりに使用します。ループバックでの開発を除き HTTPS が必須です。 |
| `api.jwt_issuer` | `API_JWT_ISSUER` | Bearer トークンの issuer を制限します。 | 受け入れる issuer を制限する場合に設定します。 |
| `api.jwt_audience` | `API_JWT_AUDIENCE` | Bearer トークンの対象 audience を指定します。 | 空でない値を指定します。 |
| `api.jwt_admin_subjects` | `API_JWT_ADMIN_SUBJECTS` | 永続化したウォレットの管理用 JWT subject の、空でない許可リストです。 | いずれかのウォレットストレージを設定する場合、1 つ以上の空でない subject が必要です。リストが空または未設定なら起動を拒否します。 |

ループバック以外の従来の API リスナーには、読み取り可能な TLS ファイルの両方と、Bearer の信頼元 `api.jwt_secret` または `api.jwks_url` のちょうど一方が必要です。TLS リスナーは TLS 1.3 を使用し、TLS 1.2 だけを提供するクライアントまたはプロキシはハンドシェイクに失敗します。既定では、API は X25519MLKEM768 を優先し、相手が対応しない場合は古典的な鍵交換を使用します。`api.require_hybrid_tls: true` を設定すると X25519MLKEM768 だけを許可します。信頼元がちょうど 1 つでなければ起動を拒否します。どちらかの信頼元を設定する場合は `api.jwt_audience` も必須で、すべての Bearer トークンの `aud` クレームを同じ値にします。audience がない、または一致しないトークンは認証に失敗します。HS256 シークレットは 32 バイト以上が必要です。JWKS URL は HTTPS を使用し、ループバックでの開発に限り HTTP を使用できます。

従来の API の JWT で認証できない場合は、Bearer トークンの各セグメントに CR または LF がないことを確認します。`MapClaims` の `exp: 0` は期限切れとして扱われ、`aud` が対応しない型の場合は `ErrInvalidType` が返ります。期限切れの診断には、期限からの経過時間が示されます。

API は既定でループバックを使用します。TLS ファイルを省略したループバックでの開発は平文で利用できますが、ループバック以外のリスナーでは TLS と Bearer 認証が必須です。

いずれかのウォレットストレージバックエンドを設定した場合、`/api/wallet/list`、`/api/wallet/get`、`/api/wallet/update`、`/api/wallet/delete` には、subject が `api.jwt_admin_subjects` に含まれる有効な Bearer JWT が必要です。ウォレットが見つからない場合、`/api/wallet/get`、`/api/wallet/update`、`/api/wallet/delete` は HTTP `404` を返し、本文には OpenAPI に定義された構造化された `api.ErrorResponse` を含めます。

```yaml
api:
  address: 0.0.0.0
  port: 8080
  tls_cert_file: /run/secrets/bursa-api-cert.pem
  tls_key_file: /run/secrets/bursa-api-key.pem
  jwks_url: https://identity.example.com/.well-known/jwks.json
  jwt_issuer: https://identity.example.com
  jwt_audience: bursa-api
```

`api.jwt_secret` はコミットする YAML ではなく、環境変数またはデプロイ用の秘密情報に保存します。

<a id="signer-transaction-policies"></a>

## 署名サービスのトランザクションポリシー

`signer.keys[].tx_policy` で、操作の種類を認識するトランザクション権限を設定します。大まかな `allow_certificates` と `allow_votes` も使用できますが、空でない `allowed_certificates` は `allow_certificates` より優先されます。空でない `allowed_voter_kinds` または `allowed_drep_ids` は、`allow_votes` ではなく許可リストモードを選択します。該当する許可リストも真偽値の許可設定もない場合、既定では操作を拒否します。

```yaml
signer:
  keys:
    - hash: "0000000000000000000000000000000000000000000000000000000000"
      tx_policy:
        allow_certificates: false
        allowed_certificates:
          - stake_registration
        allow_votes: false
        allowed_voter_kinds:
          - drep_key
        allowed_drep_ids:
          - "hex-credential-id"
```

`allowed_certificates` には次の値を指定できます。

`stake_registration`、`stake_deregistration`、`stake_delegation`、`pool_registration`、`pool_retirement`、`genesis_key_delegation`、`move_instantaneous_rewards`、`registration`、`deregistration`、`vote_delegation`、`stake_vote_delegation`、`stake_registration_delegation`、`vote_registration_delegation`、`stake_vote_registration_delegation`、`auth_committee_hot`、`resign_committee_cold`、`drep_registration`、`drep_deregistration`、`drep_update`.

`allowed_voter_kinds` には次の値を指定できます。

`committee_hot_key`、`committee_hot_script`、`drep_key`、`drep_script`、`staking_pool_key`.

`allowed_drep_ids` に 16 進数の資格情報 ID を指定すると、DRep 投票者をその ID に制限します。このリストは DRep 資格情報 ID を持たない投票者も拒否します。記載された証明書と投票者の種類のみを受け入れます。操作の種類、または有効な許可リストが必要とする詳細をデコードできない場合は署名を拒否します。

トランザクションが空でない `collateral_inputs` を持つ場合、署名認可には `total_collateral` が必要です。Bursa は担保の徴収額と返却額を、通常の値の経路と同じ設定済みの手数料、出力、合計値、ネットワーク、アドレス、ネイティブ資産、マルチアセットの各制約で評価します。呼び出し元ごとの上書き設定も担保の評価に適用します。

<a id="per-caller-transaction-restrictions"></a>

### 呼び出し元ごとのトランザクション制限

`signer.caller_policies` は、呼び出し元の subject、鍵ハッシュ、権限を狭めるトランザクション上書き設定の順のマップとして使用します。

```yaml
signer:
  caller_policies:
    "caller-subject":
      "0000000000000000000000000000000000000000000000000000000000":
        networks: ["mainnet"]
        allowed_outputs: ["addr1example"]
        max_output_ada: 100
        max_total_out_ada: 500
        max_fee_ada: 2
        allowed_certificates: ["stake_registration"]
        allowed_voter_kinds: ["drep_key"]
        allowed_drep_ids: ["hex-credential-id"]
        forbid_certificates: true
        forbid_mint: true
        forbid_withdrawals: true
        forbid_votes: true
        forbid_proposals: true
        forbid_treasury: true
```

`signer.caller_policies` の各キーは呼び出し元の subject を識別し、その下の各キーは鍵ハッシュを識別します。上書きできるフィールドは、`networks`、`allowed_outputs`、`max_output_ada`、`max_total_out_ada`、`max_fee_ada`、`allowed_certificates`、`allowed_voter_kinds`、`allowed_drep_ids`、`forbid_certificates`、`forbid_mint`、`forbid_withdrawals`、`forbid_votes`、`forbid_proposals`、`forbid_treasury` です。

Bursa は、呼び出し元ごとの上書き設定と鍵の基本ポリシーの共通部分を使用します。上書きは権限を狭めることだけが可能で、基本ポリシーが拒否する権限を付与することはできません。不明なフィールドや不正な鍵ハッシュがある場合、有効なポリシーを構築できません。

<a id="external-policy-hook"></a>

### 外部ポリシーフック

`signer.policy_hook_url` は、静的ポリシーが承認した後の外部ポリシー検査を有効にします。環境変数 `SIGNER_POLICY_HOOK_URL` が優先されます。URL には絶対 `https://` URL と空でないホスト名が必要です。Bursa はシステムの信頼ストアでサーバー証明書を検証し、リダイレクトを拒否します。タイムアウトは `signer.policy_hook_timeout_ms` でミリ秒単位に設定し、`SIGNER_POLICY_HOOK_TIMEOUT_MS` が優先されます。`0` または未設定の場合は既定の 5 秒を使用します。設定値の上限は 1 日です。

Bursa は次のフィールドを含むトランザクション概要を JSON の `POST` リクエストとして送信します。

`collateral_inputs`、`collateral_return`、`total_collateral` は `TxInspection` の API/OpenAPI 契約に含まれる任意のフィールドです。JSON と OpenAPI のモデルではこれらのフィールドを任意として扱い、対応する担保データをトランザクションが持つ場合、フックは通常の `outputs` と `fee` とともに受け取ります。

```json
{
  "type": "tx",
  "caller": "caller-subject",
  "key": "key-hash",
  "tx_id": "transaction-id",
  "fee": "1000000",
  "collateral_inputs": [
    {
      "tx_id": "collateral-transaction-id",
      "index": 0
    }
  ],
  "collateral_return": {
    "address": "addr1example",
    "lovelace": "4000000",
    "has_assets": false
  },
  "total_collateral": "1000000",
  "ttl": 50000000,
  "outputs": [
    {
      "address": "addr1example",
      "lovelace": "5000000",
      "has_assets": true
    }
  ],
  "certificate_count": 1,
  "certificates": ["stake_registration"],
  "has_mint": false,
  "withdrawal_count": 0,
  "voting_procedure_count": 1,
  "voters": [
    { "kind": "drep_key", "drep_id": "hex-credential-id" }
  ],
  "voter_kinds": ["drep_key"],
  "drep_ids": ["hex-credential-id"],
  "proposal_procedure_count": 1,
  "has_treasury_donation": true,
  "treasury_donation": "1000000",
  "certificate_deposit_total": "2000000",
  "certificate_refund_total": "1000000",
  "unresolved_certificate_deposits": 0,
  "unresolved_certificate_refunds": 0,
  "certificate_value_effects_complete": true,
  "proposal_deposit_total": "500000000"
}
```

`ttl`、`certificate_count`、`has_mint`、`withdrawal_count`、`voting_procedure_count`、`proposal_procedure_count`、`has_treasury_donation` はトランザクションの概要を示します。`voters` の各項目には `kind` と、DRep の場合に任意の `drep_id` を含めます。`treasury_donation`、`certificate_deposit_total`、`certificate_refund_total`、`proposal_deposit_total` は対応する値の合計を示します。`unresolved_certificate_deposits` と `unresolved_certificate_refunds` は未解決の証明書の件数を示し、`certificate_value_effects_complete` は証明書の値の影響を完全に判定できたかを示します。

`max_total_out_ada` は、出力と手数料に加えて、財務省への寄付、証明書の預入と返還の影響、提案の預入を合計します。必要な値の影響を解決できない場合、Bursa は署名を許可せず、閉鎖側に倒して拒否します。

フックは JSON の `POST` を受け取り、HTTP `200` と明示的な JSON 許可判定 `{"allow": true}` を返した場合だけ署名を許可します。応答本文の後続データも拒否します。通信エラー、タイムアウト、`200` 以外の応答、読めないか不正な JSON、`true` 以外の `allow` 値、トランザクション概要を完全に構築できない場合は、すべて署名を拒否します。

<a id="troubleshooting"></a>

## トラブルシューティング

- `module` が必要と報告された場合、`signer.backends[].module` に `PKCS#11` モジュールのパスを設定します。
- `token_label` または `slot` が必要と報告された場合、少なくとも一方のトークン選択フィールドを指定します。
- `pin_env` が必要、またはその環境変数が空と報告された場合、`signer.backends[].pin_env` に環境変数名を指定し、その変数でユーザー PIN を渡します。
- 鍵の種類が不正と報告された場合、各 `signer.backends[].keys[].type` をリファレンスに記載された対応値に設定します。


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
