---
title: Referencia de decodificación CBOR y API
description: Contratos públicos para racionales, vistas prestadas de mapas CBOR, validación de campos Conway y constructores Plutus.
---

## Descripción general

Esta página describe los contratos visibles para las integraciones que decodifican CBOR con `gouroboros`. Incluye los límites de `cbor.Rat`, el callback de `DecodeRawMapViewChecked`, la validación de campos de transacciones Conway y la forma válida y JSON de `ConstructorDecoder`.

## Racionales `cbor.Rat` con etiqueta 30

`cbor.Rat` representa un racional CBOR con la etiqueta `30`. La entrada debe contener exactamente una etiqueta `30` seguida de una lista con dos elementos: numerador y denominador. Cada elemento debe ser un entero CBOR o un entero grande con etiqueta `2` o `3`. El denominador no puede ser cero.

La decodificación reduce primero la fracción. Después de la reducción, rechaza el racional si el numerador o el denominador ocupa más de `4,096` bits. Por tanto, el límite se aplica a la forma reducida, no a la anchura de los componentes antes de reducirlos.

```go
var ratio cbor.Rat
if _, err := cbor.Decode(data, &ratio); err != nil {
	// Los racionales cuya forma reducida supera 4,096 bits no son válidos.
	return err
}
```

## `DecodeRawMapViewChecked`

`DecodeRawMapViewChecked` decodifica un mapa en `map[K]RawMessage` y recibe un callback por cada campo:

```go
fields, bytesRead, err := cbor.DecodeRawMapViewChecked[uint64](
	data,
	func(field uint64, value []byte) error {
		return validateField(field, value)
	},
)
```

El callback recibe la clave y los bytes de la codificación original del valor antes de que la biblioteca almacene el campo en el mapa. `value` conserva las etiquetas iniciales, incluidas las etiquetas CBOR de autodescripción. El callback puede rechazar el campo antes de que el decodificador lea el siguiente par del mapa.

Los `RawMessage` devueltos apuntan directamente a `data` y forman una vista prestada. La vista elimina las etiquetas CBOR de autodescripción iniciales para coincidir con `DecodeRawMapView`. La aplicación debe conservar `data` y no modificarlo mientras utilice `fields`.

## Validación de campos de transacciones Conway

El decodificador del cuerpo de transacción Conway valida los bytes originales de cada valor y rechaza las siguientes formas:

| Campo | Forma requerida |
| --- | --- |
| `6` | El campo está retirado y no puede aparecer. |
| `3`, `8`, `15`, `17`, `21` | Entero sin signo CBOR. |
| `7`, `11` | Cadena de bytes CBOR. |
| `16` | Matriz o mapa CBOR. |

El decodificador no exige los campos opcionales. Cuando aparecen, deben usar la forma indicada; una etiqueta delante de un valor no convierte una representación codificada no permitida en válida. El decodificador también rechaza el campo `21` cuando contiene un entero negativo.

## Validez y JSON de los constructores

`ConstructorDecoder` reconoce las siguientes etiquetas de constructor:

- Las etiquetas `121` a `127` representan las alternativas `0` a `6`.
- Las etiquetas `1280` a `1400` representan las alternativas `7` a `127`.
- La etiqueta `102` representa las alternativas `128` y superiores mediante el contenido `[alternative_number, fields]`.

El decodificador exige una lista CBOR para los campos de cualquier constructor. Para la etiqueta `102`, exige exactamente dos elementos: el número de alternativa y la lista de campos. También rechaza el contenido con elementos faltantes o adicionales.

```go
var constructor cbor.ConstructorDecoder
if _, err := cbor.Decode(data, &constructor); err != nil {
	return err
}

var fields MyFields
if err := constructor.DecodeFields(&fields); err != nil {
	return err
}
```

`ConstructorDecoder.MarshalJSON` produce el AST JSON de Cardano con esta forma:

```json
{"constructor":0,"fields":[{"int":42}]}
```

El serializador incluye los constructores anidados de forma recursiva dentro de `fields`. Cuando un `Value` contiene un constructor, su representación AST aparece en la propiedad JSON `json` junto con la representación CBOR conservada.

---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>