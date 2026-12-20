---
title: Resolve transaction senders with Kupo
description: Configure optional Kupo input resolution so Adder filters can match the outputs a transaction spends.
---

Transaction inputs contain output references, not the address, assets, or policy
of the output being spent. Adder can query Kupo for those outputs and attach
them to each transaction event as `resolvedInputs`.

The Cardano address, asset, and policy filters inspect both collections:

| Event field | What it represents | Typical match |
| --- | --- | --- |
| `outputs` | New outputs created by the transaction | Receiver or change address |
| `resolvedInputs` | Previous outputs consumed by the transaction | Sender or spent assets |

Kupo is optional. Without it, ChainSync still emits transaction events, but an
address that appears only on a spent output cannot match. The mempool input can
resolve outputs created by another transaction in the same poll; it uses Kupo
for older on-chain outputs.

## Prepare Kupo

Use a Kupo instance synchronized to the same Cardano network as Adder. Its
match patterns must retain every output Adder may need to resolve. A full index
uses Kupo's `*` match pattern. A narrower pattern is suitable only when it is
guaranteed to include the sender outputs you monitor.

Adder accepts an `http` or `https` Kupo endpoint. Use a loopback endpoint when
Kupo runs on the same host. Save this configuration as `adder.yaml`:

```yaml
input: chainsync
kupo_url: http://127.0.0.1:1442

plugins:
  input:
    chainsync:
      network: mainnet
```

The top-level `kupo_url` value is a fallback for inputs that support Kupo. To
configure one input independently, use
`plugins.input.chainsync.kupo-url` or
`plugins.input.mempool.kupo-url` instead.

ChainSync can use either Kupo or a Blockfrost-compatible provider, but not both
at the same time. Configure Blockfrost with
`--input-chainsync-blockfrost-url` or
`plugins.input.chainsync.blockfrost-url`. The URL must end in `/api/v0`, cannot
include credentials, a query, or a fragment, and must use HTTPS except for HTTP
on a literal loopback address used in tests. If global `KUPO_URL` would select
Kupo, set the ChainSync `kupo-url` value to `""` to select Blockfrost.

You can also set the shared endpoint in the environment:

```sh
export KUPO_URL=http://127.0.0.1:1442
```

The complete option and precedence rules are in the
[command reference](/guides/adder/006-command_list/#optional-kupo-input-resolution).

## Match a sender address

Set `SENDER_ADDRESS` to a payment or stake address whose UTxO is spent by a
transaction. For a clear check, choose a transaction that does not create a new
output at that same address; otherwise the ordinary output match would hide
whether input resolution worked.

```sh
export SENDER_ADDRESS=addr1q...

adder \
  --config adder.yaml \
  --filter-type input.transaction \
  --filter-address "$SENDER_ADDRESS"
```

When the transaction arrives, Adder asks the selected provider for each
referenced output. Adder preserves input order and accepts provider data only
when it includes every requested output. The filter matches when one resolved
output uses `SENDER_ADDRESS`, even though none of the transaction's new outputs
does.

If the provider is unavailable, behind the node, or does not return a referenced
output, Adder treats the provider data as unavailable. When a lookup fails or
the provider returns incomplete data, ChainSync continues with the transaction
event without resolved inputs. Adder skips resolution for invalid phase-2
transactions. The mempool input may retain other inputs it resolved
successfully. Check provider synchronization and match patterns before changing
the Adder filter.

A ChainSync transaction emitted without resolved inputs is not retried when
Kupo recovers. A mempool transaction that remains present is also not
reprocessed on later polls. Sender-only filters therefore miss those events;
replay the affected source data after Kupo is synchronized when completeness is
required.
