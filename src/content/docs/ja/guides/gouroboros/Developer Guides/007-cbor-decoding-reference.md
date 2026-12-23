---
title: CBOR デコードと API 動作リファレンス
description: gOuroboros の tag 30 有理数、借用マップビュー、Conway トランザクションフィールド、Plutus コンストラクターのデコード契約を説明します。
---

## 概要

このページでは、`cbor.Rat`、`DecodeRawMapViewChecked`、`ConwayTransactionBody`、`ConstructorDecoder` に関する CBOR デコードの契約を説明します。対象は、入力を受け取る API の検証条件、エラーになる入力、借用データの有効期間、JSON 表現です。

## tag 30 の有理数

`cbor.Rat` は CBOR tag `30`（`CborTagRational`）で表す有理数をデコードします。入力は、tag `30` に続く、分子と分母をこの順に含む 2 要素のリストでなければなりません。

```go
const CborTagRational = 30
```

分子と分母には、CBOR の整数、または正負の bignum（tag `2` または tag `3`）を指定できます。デコーダーは次の入力を拒否します。

- tag `30` がない入力、別の tag、または tag が 2 つ以上続く入力
- 要素数が 2 ではないリスト
- 整数または bignum ではない分子または分母
- 分母が `0`
- 約分後の分子または分母が `4,096` ビットを超える有理数

4,096 ビットの制限は、入力された分子と分母を約分した後の値に適用します。約分前の値が大きくても、約分後の分子と分母がそれぞれ制限以内であればデコードできます。

## `DecodeRawMapViewChecked`

`DecodeRawMapViewChecked` は、CBOR マップをデコードし、各フィールドを保存する前にコールバックで検証します。

```go
func DecodeRawMapViewChecked[K RawMapKey](
	data []byte,
	checkField func(K, []byte) error,
) (map[K]RawMessage, int, error)
```

`checkField` は、マップキーと、そのフィールドの元のエンコード済み値を受け取ります。デコーダーは値をマップに保存する前にコールバックを呼び出し、コールバックがエラーを返すとデコードを停止します。コールバックが受け取る値のバイト列には、保存時にビューから取り除く先頭の self-described CBOR tag（自己記述 CBOR tag）も含まれます。

`RawMessage` は `data` の内容を直接参照する借用値です。呼び出し元は、マップを使用している間 `data` を変更せず、その記憶領域を有効な状態に保ちます。戻り値の `int` は読み取ったバイト数です。

## Conway トランザクションボディーのフィールド検証

Conway の `ConwayTransactionBody` は、トランザクションボディーの CBOR マップをデコードするときに、次の条件を検証します。

- Conway はフィールド `6` を廃止しているため、そのフィールドが存在するとデコーダーは拒否します。
- フィールド `3`、`8`、`15`、`17`、`21` の値は、CBOR の unsigned integer でなければなりません。
- フィールド `7`、`11` の値は、CBOR の byte string でなければなりません。
- フィールド `16` の値は、CBOR の array または map でなければなりません。
- フィールド `21` の値に負の整数は指定できません。

デコーダーは、上記のフィールドの値が CBOR tag で始まる場合も拒否します。検証コールバックは値の元のエンコードを受け取るため、`DecodeRawMapViewChecked` が保存用の値から self-described tag（自己記述 tag）を取り除く前に、CBOR wire format（CBOR のエンコード形式）上の tag を検出できます。

## コンストラクターの形式と JSON

`ConstructorDecoder` は、次の CBOR tag を Plutus のコンストラクターとして受け取ります。

| CBOR tag | 代替番号 |
| --- | --- |
| `121`–`127` | `0`–`6` |
| `1280`–`1400` | `7`–`127` |
| `102` | `128` 以上 |

コンストラクターのフィールドは必ず CBOR の list でなければなりません。tag `102` を使用する一般コンストラクターの内容は、代替番号とフィールドリストだけをこの順に含む、正確に 2 要素の配列でなければなりません。追加の要素、代替番号の欠落、フィールドリストの欠落は拒否します。代替番号は `uint` に収まる必要があります。

```go
func (cd ConstructorDecoder) Tag() uint
func (cd ConstructorDecoder) Fields() RawMessage
func (cd ConstructorDecoder) DecodeFields(dest any) error
```

`DecodeFields` の宛先は、フィールドの CBOR 構造に対応させます。たとえば、list には slice を使用し、固定長配列には `StructAsArray` を使用します。

`ConstructorDecoder.MarshalJSON` は、Cardano の抽象構文木（AST）形式で次の JSON を生成します。

```json
{"constructor":N,"fields":[...]}
```

ここで `N` は代替番号です。`cbor.Value.MarshalJSON` がコンストラクターを含む値を処理する場合、元の CBOR を 16 進数で表す `cbor` プロパティと、AST 形式の `json` プロパティを含めます。

---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>