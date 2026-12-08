---
title: plutigo
description: 純粋なGo実装のplutigoで、GoからPlutusデータとスクリプトを扱います。
---

純粋なGoによる[Plutus](https://github.com/IntersectMBO/plutus)の実装です。

フルノードに必要なのはUntyped Plutus Coreだけなので、このパッケージはそのサポートのみを目指しています。Typed Plutus CoreやPlutus IRなどはPlinth向けです。

## CEKコストモデルでの実行

CEKのコストモデルでは、繰り返し発生するマシンステップの料金に0を指定できます。ただし、負の料金は無効です。起動時の料金も0以上でなければなりません。

ステップ料金が0のコストモデルでは、終了しない項が予算を使い切らない可能性があります。`Machine.Run`は`context.Background()`を使用するためキャンセルできません。終了しない可能性のある項を評価する場合は、呼び出し側がキャンセル可能なコンテキストを用意し、そのコンテキストで`Machine.RunContext`を使用して実行を制限してください。
