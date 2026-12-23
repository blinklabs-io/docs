---
title: CBOR decoding and API reference
description: Decode bounded rationals, validate borrowed raw maps, and inspect Plutus constructors in gOuroboros.
---

# CBOR Decoding and API Reference

This page describes the externally visible decoding behavior for `cbor.Rat`, `cbor.DecodeRawMapViewChecked`, Conway transaction bodies, and Plutus constructors.

## Bounded tag 30 rationals

`cbor.Rat` represents a CBOR tag 30 rational. The decoder accepts one tag 30 that wraps a CBOR array containing exactly two items:

```text
tag 30([numerator, denominator])
```

The array can use either definite or indefinite length. Each component must be a CBOR integer or a bignum: positive and negative integers use the normal integer forms, and bignums use tag 2 or tag 3. The denominator must not be zero.

The decoder rejects an untagged array, a tag other than 30, more than one tag, an array with any number of items other than two, or a component with a different CBOR type.

The decoder reduces the numerator and denominator before applying the width limit. Each reduced component must be no wider than `4,096` bits. A rational whose reduced numerator or denominator exceeds that limit fails during decoding with an error stating that the reduced numerator or denominator exceeds `4,096` bits.

## Checked borrowed raw map views

`cbor.DecodeRawMapViewChecked` decodes a CBOR map into a borrowed `map[K]cbor.RawMessage` and lets the caller validate each field while the map is decoded:

```go
fields, bytesRead, err := cbor.DecodeRawMapViewChecked[uint64](
	data,
	func(key uint64, encodedValue []byte) error {
		return validateField(key, encodedValue)
	},
)
```

The callback receives the decoded key and the original encoded value for each field. The value bytes include leading CBOR tags, including self described tags, at callback time. After the callback succeeds, the returned borrowed view removes leading self described tags in the same way as `cbor.DecodeRawMapView`; other tags remain in the returned `RawMessage`.

Callback errors stop decoding and return the error. Malformed maps and duplicate keys also return errors. The returned values reference `data` directly, so the caller must keep the input bytes available and immutable for as long as the borrowed map remains in use.

### Conway transaction body fields

Conway transaction body decoding rejects retired field `6`. It also rejects a tagged optional value or a value with the wrong wire type for the following fields:

| Field | Required wire type |
| --- | --- |
| `3`, `8`, `15`, `17`, `21` | Unsigned integer |
| `7`, `11` | Byte string |
| `16` | Array or map |

These checks reject tagged encodings for the listed optional fields instead of allowing a tag to disguise a different wire type. The decoder also continues to reject malformed transaction body maps and duplicate field keys.

## Plutus constructors and AST JSON

`ConstructorDecoder` accepts the Plutus constructor tag families:

| CBOR tag | Constructor alternatives | Encoding |
| --- | --- | --- |
| `121` through `127` | `0` through `6` | The tag content is the fields list. |
| `1280` through `1400` | `7` through `127` | The tag content is the fields list. |
| `102` | General constructor form | The tag content is `[alternative number, fields]`. |

Every constructor fields value must be a CBOR list. A general constructor with tag `102` must contain exactly two items: the alternative number followed by the fields list. The decoder rejects a tag 102 content value that is not an array, that omits either item, that contains extra items, or whose fields item is not a list.

`Value` renders nested constructors as Cardano style AST JSON. Each constructor uses the following shape:

```json
{"constructor":N,"fields":[...]}
```

For example, a constructor with alternative `0` containing an alternative `1` with no fields renders as:

```json
{
  "constructor": 0,
  "fields": [
    {
      "constructor": 1,
      "fields": []
    }
  ]
}
```

Unsupported constructor tags, malformed constructor wrappers, and constructor fields that are not lists return decoding errors.

---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>