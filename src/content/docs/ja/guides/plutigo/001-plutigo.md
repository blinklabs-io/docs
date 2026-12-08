---
title: plutigo
description: 純粋なGo実装のplutigoで、GoからPlutusデータとスクリプトを扱います。
---

純粋なGoによる[Plutus](https://github.com/IntersectMBO/plutus)の実装です。

フルノードに必要なのはUntyped Plutus Coreだけなので、このパッケージはそのサポートのみを目指しています。Typed Plutus CoreやPlutus IRなどはPlinth向けです。

## CEKの実行とコストモデル

CEKのコストモデルでは、繰り返し発生するマシンステップの料金を0にできます。ただし、負の料金は無効です。起動時の料金を含め、料金に負の値を指定することはできません。

ステップ料金が0のコストモデルでは、終了しない項が予算を使い切らない可能性があります。`Machine.Run`は`context.Background()`を使用するためキャンセルできません。終了しない可能性のある項を評価する場合は、呼び出し側がキャンセル可能なコンテキストを用意し、`Machine.RunContext`を使用して実行を制限してください。
