---
title: Network selection
description: Select the Vector networks by name and use their bootstrap peers.
---

This reference describes the network fields and lookup behavior for the `vector-mainnet` and `vector-testnet` networks.

## Network fields

Each predefined network provides these selection fields:

- `Name` identifies the network for `NetworkByName` lookup.
- `Id` provides the network ID used for addresses.
- `NetworkMagic` provides the value matched by `NetworkByNetworkMagic`.
- `BootstrapPeers` lists the peer addresses and ports for the network.

Both Vector entries use the same `Id` and `NetworkMagic` values as Cardano mainnet. Their names and bootstrap peers distinguish them:

| Network | `Id` | `NetworkMagic` | `BootstrapPeers` |
| --- | ---: | ---: | --- |
| `vector-mainnet` | `1` | `764824073` | `relay-0.vector.mainnet.apexfusion.org:5521`, `relay-1.vector.mainnet.apexfusion.org:5521` |
| `vector-testnet` | `1` | `764824073` | `relay-0.vector.testnet.apexfusion.org:5520`, `relay-1.vector.testnet.apexfusion.org:5520` |

## Select a Vector network by name

Use `NetworkByName` and verify its boolean result before reading the returned network's `BootstrapPeers`:

```go
package main

import (
	"fmt"

	ouroboros "github.com/blinklabs-io/gouroboros"
)

func main() {
	network, ok := ouroboros.NetworkByName("vector-mainnet")
	if !ok {
		return
	}

	for _, peer := range network.BootstrapPeers {
		fmt.Printf("%s:%d\n", peer.Address, peer.Port)
	}
}
```

Replace `vector-mainnet` with `vector-testnet` to select the testnet entry and its bootstrap peers.

## Numeric lookup behavior

`NetworkById` and `NetworkByNetworkMagic` return the first matching entry in the predefined network list. The list places Cardano mainnet before the Vector entries:

- `NetworkById(1)` returns `NetworkCardanoMainnet`.
- `NetworkByNetworkMagic(764824073)` returns `NetworkCardanoMainnet`.

:::caution
**Warning:** Numeric lookups cannot distinguish `vector-mainnet` or `vector-testnet` from Cardano mainnet. Applications selecting a Vector network must use `NetworkByName` and the returned named network's `BootstrapPeers`.
:::