---
title: Dingoプラグインの配布
description: Dingo外部プラグインのインストール、検証、更新、削除と設定を説明します。
---

外部プラグインは、ストレージの役割やAPIなどの機能をノードに提供する独立した実行ファイルです。プラグインは署名付きOCIアーティファクトとして配布され、`dingo plugin` がインストールを管理します。`plugins.lock` はノードが実行できる内容を正確に固定します。

このページでは、プラグインのインストールと運用を説明します。プラグインの作成とプラグインプロトコルについては、[プラグイン開発リファレンス](https://github.com/blinklabs-io/dingo/blob/main/database/plugin/PLUGIN_DEVELOPMENT.md#out-of-process-providers)を参照してください。

## インストールの動作

```sh
dingo plugin install ghcr.io/blinklabs-io/dingo-plugin-<name>:v0.1.0
```

1. タグを、リリースの署名付きイメージインデックスのダイジェストに解決します。参照にはタグまたはダイジェストが必要です。暗黙の`latest`はありません。`vX.Y.Z`形式のタグを指定した場合、Dingoは署名付きマニフェストのバージョンがタグと完全に一致することを確認し、一致しない場合はインストール前に拒否します。ダイジェスト参照とバージョン形式ではないタグは、この一致確認の対象外です。
2. レジストリ内のそのダイジェストの隣に保存されたSigstoreバンドルを探し、バンドルがダイジェストを証明し、[信頼されたアイデンティティ](#信頼ポリシー)が署名した場合だけリリースを受け入れます。バンドルがないリリースや、別の署名者が署名したリリースは拒否され、何も書き込まれません。
3. このホストの`os/arch`向けのビルドを取得して展開します。すべてのblobをダイジェストと照合するため、展開したファイルは署名付きインデックスのダイジェストによって保護されます。
4. プラグイン、署名者、機能、要求された権限を表示して確認を求めます。`--yes`を指定すると確認なしで承認します。非対話型のインストールにはこのオプションが必要です。
5. `<dir>/<name>/<digest>/`にインストールし、プラグインを`plugins.lock`に記録します。同じプラグインの以前のリリースは削除されます。

`--platform os/arch`を指定すると、別のプラットフォーム向けのビルドをインストールします。

## コマンド

| コマンド | 動作 |
| --- | --- |
| `dingo plugin install <ref>` | リリースを検証してインストールし、固定します。 |
| `dingo plugin list` | 固定されたプラグインと、ファイルがロックに一致するかどうか（`ok`、`mismatch`、`missing`）を一覧表示します。ロックに記録されていないディレクトリは`unlocked`として表示します。 |
| `dingo plugin remove <name>` | プラグインとそのロックエントリを削除します。 |
| `dingo plugin verify [name]` | ディスク上のファイルをロックと照合します。これはノードが起動時に実行する検査です。`--online`を指定すると、固定されたダイジェストを取得して署名を再検証し、インストール済みファイルが署名付きリリースの内容と一致することも確認します。 |
| `dingo plugin update [name]` | `--to <tag>`を指定しない自動更新では、Dingoは最も高い`vX.Y.Z`タグを選択します。ただし、現在インストールされている厳密な`vX.Y.Z`バージョンより古い候補を自動更新の対象にしません。現在のバージョンが厳密な`vX.Y.Z`形式でなく、バージョンの順序を判定できない場合は、Dingoは自動選択を拒否します。意図的に古いリリースへ移行する場合は、`--to <tag>`でタグを明示します。新しいリリースは信頼されたアイデンティティによって署名されている必要があります。要求する権限が付与済みの権限を超える更新では内容を表示して再承認を求めます。それ以外の更新では、以前の許可範囲内で新しいリリースが宣言する権限を付与します。`verify --online`と`update`はロックに記録されたプラットフォームを使用します。 |

名前を指定しない`verify`と`update`は、すべての固定済みプラグインに対して実行します。

## 信頼ポリシー

デフォルトでは、インストール時にBlink Labsのリリース署名アイデンティティだけを受け入れます。対象は、GitHub ActionsのOIDC発行者によって証明された、`vX.Y.Z`タグ上で実行される`blinklabs-io/dingo-plugins`の`release.yml`ワークフローです。

ポリシーは`pluginStore.trust`で設定できます。これにより、フォークで独自のリリースワークフローを受け入れられます。各アイデンティティには発行者と、証明書のサブジェクトが全体一致する必要があるパターンを指定します。

署名の検査にはSigstoreの信頼ルートが必要です。デフォルトではTUF経由で取得するため、ネットワーク接続が必要です。オフラインで検証するには、`pluginStore.trust.trustedRoot`にローカルの`trusted_root.json`を指定します。

レジストリには匿名でアクセスします。プライベートレジストリはサポートしません。

## `plugins.lock`

`plugins.lock`（デフォルトは`<dir>/plugins.lock`）は`dingo plugin`だけが書き込むJSONファイルです。各プラグインについて、リポジトリ、バージョン、プラットフォーム、署名付きインデックスのダイジェスト、インストール済みの実行ファイルと`manifest.json`のSHA-256、付与した権限を記録します。安全にコミットできます。

このファイルを変更するコマンドは、同じディレクトリにある`plugins.lock.guard`を排他的にロックします。そのため、同時に実行した2つのインストールが互いのエントリを上書きすることはありません。

ノードはプラグインの実行ファイルをロックからだけ解決します。起動時と`dingo plugin verify`では、次のいずれかに該当するプラグインを拒否します。

- プラグインがロックに存在しない。
- `<dir>/<name>/<digest>/`が存在せず、通常のファイル（シンボリックリンクではないファイル）を保持していない。
- 実行ファイルとマニフェストのハッシュがロックの値と一致しない。
- ファイルがグループまたはその他のユーザーによって書き込み可能である。Unixでは、リリースディレクトリからファイルシステムのルートまでのすべてのディレクトリが、現在のユーザーまたはrootによって所有され、グループまたはその他のユーザーによって書き込み可能ではない必要があります。ただし、sticky bitが設定されている場合を除きます。シンボリックリンクされたストアディレクトリは追跡し、両方のディレクトリ階層を検査します。これにより、別のユーザーが検証済みの実行ファイルを別のファイルに差し替えることを防ぎます。

拒否が発生すると、プラグインを実行する前にノードを停止します。読み取れないロックや認識できないロックもエラーとして扱います。何も許可しない空のロックや、すべてを許可するロックとして扱うことはありません。

機能を設定する場所で、インストール済みプラグインを名前で選択します。現在、ノードは`plugins.storage.backup`の外部プロバイダーを起動するため、プラグイン名は次の場所に指定します。

```yaml
plugins.storage.backup.provider: <name>
```

`command`や`permissions`は指定しないでください。これらはロックから取得され、これらを指定した選択はロックを迂回できないように拒否されます。

ノードは、機能に関係なくすべてのプラグイン選択でロックを検査します。独自の`command`または`permissions`を指定しているプロバイダーがロックに存在しない場合、Dingoは実行ファイルを検証していないため、`pluginStore.allowDev`を有効にしない限り拒否します。

### 権限

マニフェストはプラグインが保持できる権限の上限を宣言します。ロックには付与した権限を記録します。ロックを編集して狭めない限り、マニフェストが宣言するすべての権限が付与されます。ノードは付与内容をプラグインに渡します。プラグイン自身のマニフェストを超える権限を付与すると、起動エラーになります。権限はサンドボックスによって強制されないため、ノードはプロセスを制限しません。

## 開発用プラグイン

```yaml
pluginStore:
  allowDev: true
plugins:
  storage:
    backup:
      provider: file:///home/me/src/my-plugin/dingo-plugin-myplugin
```

`file://`プロバイダーは、インストール、署名検査、ロックを使わずにローカルの実行ファイルを実行します。`pluginStore.allowDev`（`--plugin-allow-dev`）が有効な場合だけ動作し、起動時に警告を記録します。プラグイン名はファイル名から`dingo-plugin-`プレフィックスを除いた値です。バックアップ先URIでは、その名前をスキームとして使用します（`myplugin://bucket/prefix`）。本番環境では有効にしないでください。

## 設定

| 設定 | フラグ | 環境変数 | デフォルト |
| --- | --- | --- | --- |
| `pluginStore.dir` | `--plugin-dir` | `DINGO_PLUGIN_STORE_DIR` | `.dingo-plugins` |
| `pluginStore.lockFile` | `--plugin-lock-file` | `DINGO_PLUGIN_STORE_LOCK_FILE` | `<dir>/plugins.lock` |
| `pluginStore.allowDev` | `--plugin-allow-dev` | `DINGO_PLUGIN_STORE_ALLOW_DEV` | `false` |
| `pluginStore.trust.trustedRoot` | `--plugin-trusted-root` | `DINGO_PLUGIN_STORE_TRUSTED_ROOT` | TUF経由のpublic-goodルート |
| `pluginStore.trust.identities` | YAMLのみ |  | Blink Labsのリリースワークフロー |

完全なブロックについては`dingo.yaml.example`を参照してください。

## トラブルシューティング

- **`has no signature`または`no trusted signature`**: リリースにSigstoreバンドルがないか、信頼ポリシーのアイデンティティによって署名されたバンドルがありません。メッセージには各バンドルが失敗した理由が表示されます。
- **`fetch Sigstore trusted root`**: TUFルートを取得できませんでした。オフラインで使用するには`trustedRoot`を設定します。
- **`does not match the plugin lock`**: インストール後にファイルが変更されたか、リリースディレクトリがないか、ファイルがグループまたは全ユーザーに対して書き込み可能です。`dingo plugin verify <name>`を実行し、修復するには`dingo plugin install`で再インストールします。
- **`plugin has no build for <os/arch>`**: リリースが対象プラットフォームを公開していません。`--platform`で別のプラットフォームをインストールできますが、このホストでは実行できません。


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
