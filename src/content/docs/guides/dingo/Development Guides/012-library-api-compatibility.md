---
title: Dingo Library API Compatibility
description: Configure public Mithril APIs and use the current LeiosNotify enqueue contract when embedding Dingo.
---

# Dingo Library API Compatibility

## Overview

This reference covers the public APIs for embedding node-managed Mithril and the current `LeiosNotify` vote enqueue contract. It focuses on configuration, method signatures, and timing rules that affect an integration at compile time or runtime.

## Public Mithril API

The root `github.com/blinklabs-io/dingo` package exposes the Mithril configuration surface:

| API | Purpose |
| --- | --- |
| `dingo.MithrilConfig` | Public configuration type for Mithril, including node-managed catch-up settings. |
| `dingo.DefaultMithrilConfig()` | Returns the default Mithril configuration. Set `Enabled` to `true` to enable node-managed catch-up. |
| `dingo.WithMithrilConfig(cfg)` | Adds a `MithrilConfig` value to a `dingo.Config`. |
| `(*dingo.Config).Mithril()` | Returns the configured `MithrilConfig` value. |

The `github.com/blinklabs-io/dingo/mithril/nodemithril` package provides node-managed factories:

- `nodemithril.New` creates the node-managed Mithril catch-up implementation.
- `nodemithril.NewReimporter` creates the ledger reimport implementation.

### Configuration example

Start with `dingo.DefaultMithrilConfig()` so the required operational values remain populated, enable Mithril, and provide the public node-managed catch-up factories:

```go
package main

import (
	dingo "github.com/blinklabs-io/dingo"
	"github.com/blinklabs-io/dingo/mithril/nodemithril"
)

func nodeConfig() dingo.Config {
	mithrilConfig := dingo.DefaultMithrilConfig()
	mithrilConfig.Enabled = true

	return dingo.NewConfig(
		dingo.WithMithrilConfig(mithrilConfig),
		dingo.WithMithrilCatchUp(nodemithril.New),
		dingo.WithMithrilLedgerReimport(nodemithril.NewReimporter),
	)
}
```

### Startup validation

When node-managed Mithril is enabled and a catch-up factory is configured, Dingo validates these values before startup:

- `batchChunks` must be at least `1`.
- `windowChunks` must be at least `batchChunks`.
- `downloadWorkers` must be at least `1`.
- `checkInterval` must be positive.
- `retryBackoff` must be positive.

Dingo rejects startup when history expiry is enabled together with node-managed Mithril and `api` storage uses an IndexerDB. This combination cannot replay the required history.

## LeiosNotify enqueue API

The exported `Ouroboros` methods require a relay deadline. In the signatures below, `lcommon` refers to the import alias for `github.com/blinklabs-io/gouroboros/ledger/common`.

```go
func (o *Ouroboros) EnqueueLeiosPrototypeVote(
	vote lcommon.LeiosPrototypeVote,
	relayUntil time.Time,
)

func (o *Ouroboros) EnqueueLeiosPrototypeVoteFromPeer(
	vote lcommon.LeiosPrototypeVote,
	originConnKey string,
	relayUntil time.Time,
)
```

`relayUntil` controls the latest time at which Dingo sends the vote to a peer. A zero `time.Time` sets no deadline. Dingo still limits a queued vote to a 30-second queue age, so a nonzero deadline can shorten the queue lifetime but cannot extend it.

The previous method forms without `relayUntil` are not compatible with the current API. Callers that used those forms must add the argument; pass `time.Time{}` when the integration has no relay limit.

### Delivery behavior

- Dingo holds an accepted peer vote that arrives within the two-second tolerance before its vote window opens. Dingo releases the vote when the window opens.
- A vote that arrives later than the relay cutoff can remain stored and counted, but Dingo does not relay it after the cutoff.
- Dingo batches up to `16` queued votes in one notification message.
- Dingo deduplicates outbound votes per connection, slot, and committee seat. A connection does not receive a second vote for the same seat in the same slot after a rollback, header invalidation, or queue eviction.