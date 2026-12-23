---
title: Selección de red
description: Selecciona las redes Vector por nombre y consulta sus peers de arranque.
---

gOuroboros proporciona las redes Vector `vector-mainnet` y `vector-testnet`. Selecciona estas redes por nombre para obtener sus peers de arranque.

## Redes Vector

| Nombre | ID | Network magic | Peers de arranque |
| --- | ---: | ---: | --- |
| `vector-mainnet` | `1` | `764824073` | `relay-0.vector.mainnet.apexfusion.org:5521`, `relay-1.vector.mainnet.apexfusion.org:5521` |
| `vector-testnet` | `1` | `764824073` | `relay-0.vector.testnet.apexfusion.org:5520`, `relay-1.vector.testnet.apexfusion.org:5520` |

## Selección por nombre

Usa `NetworkByName` con `vector-mainnet` o `vector-testnet` para seleccionar la entrada Vector correspondiente:

```go
package main

import (
	"fmt"

	"github.com/blinklabs-io/gouroboros"
)

func main() {
	network, ok := ouroboros.NetworkByName("vector-mainnet")
	if !ok {
		panic("network not found")
	}

	fmt.Println(network.Name)
}
```

> **Advertencia:** `NetworkById(1)` y `NetworkByNetworkMagic(764824073)` devuelven Cardano mainnet, no una red Vector. Usa `NetworkByName` para seleccionar `vector-mainnet` o `vector-testnet`.