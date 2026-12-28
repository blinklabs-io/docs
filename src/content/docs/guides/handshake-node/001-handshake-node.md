---
title: Handshake Node
description: Install Handshake Node, verify a local regtest node, and operate a Handshake mainnet node.
---

Handshake Node is a full node for the Handshake (HNS) blockchain. It validates
and relays blocks and transactions, tracks Handshake name state, and provides
JSON-RPC for querying the chain and submitting transactions. Use a separate
wallet to manage keys and sign transactions.

| Network | Use | Default P2P port | Default RPC port |
| --- | --- | --- | --- |
| Mainnet | Public Handshake network and the default when you start the node | 12038 | 12037 |
| Regtest | Local testing with `--regtest` | 14038 | 14037 |

## Install

Download the [v0.5.2 release archive](https://github.com/blinklabs-io/handshake-node/releases/tag/v0.5.2)
for your operating system and CPU. The archive contains both `handshake-node`
and the `hnsctl` RPC client. This Linux x86-64 example uses `curl`, `tar`,
and `install`. Run it from an empty directory.

```sh
archive=handshake-node-v0.5.2-linux-amd64.tar.gz
curl -fLO "https://github.com/blinklabs-io/handshake-node/releases/download/v0.5.2/$archive"
tar -xzf "$archive"
mkdir -p "$HOME/.local/bin"
install -m 0755 handshake-node hnsctl "$HOME/.local/bin/"
export PATH="$HOME/.local/bin:$PATH"
handshake-node --version
hnsctl --version
```

Add `$HOME/.local/bin` to `PATH` in each terminal you use below. To build
from source, check out tag `v0.5.2`, install Go 1.26.10 or later, and run
`make build` in the [source repository](https://github.com/blinklabs-io/handshake-node/tree/v0.5.2).
The build places the binaries in the repository directory.

## Run a local node

Start a regtest node with its own data and logs, no P2P listener, and
authenticated TLS RPC on loopback. The example uses `openssl` to create a
temporary RPC password and includes a regtest-only payout address for generating
one test block.

In the first terminal, prepare the private configuration and start the node
in the foreground.

```sh
umask 077
run_dir=$(mktemp -d)
rpc_pass=$(openssl rand -hex 24)

cat > "$run_dir/node.conf" <<EOF
[Application Options]
datadir=$run_dir/data
logdir=$run_dir/logs
nolisten=1
nodnsseed=1
rpclisten=127.0.0.1:14037
rpccert=$run_dir/rpc.cert
rpckey=$run_dir/rpc.key
rpcuser=regtest
rpcpass=$rpc_pass
miningaddr=rs1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqn6kda
EOF

cat > "$run_dir/hnsctl.conf" <<EOF
[Application Options]
rpcserver=127.0.0.1:14037
rpccert=$run_dir/rpc.cert
rpcuser=regtest
rpcpass=$rpc_pass
EOF

printf 'Regtest directory: %s\n' "$run_dir"
handshake-node --configfile="$run_dir/node.conf" --regtest --regtestpersist
```

Wait for the RPC listener message. In a second terminal, set `run_dir` to the
directory printed above and run these commands.

```sh
run_dir=/path/printed/by/the/node
hnsctl --configfile="$run_dir/hnsctl.conf" getblockchaininfo
hnsctl --configfile="$run_dir/hnsctl.conf" getconnectioncount
hnsctl --configfile="$run_dir/hnsctl.conf" generate 1
hnsctl --configfile="$run_dir/hnsctl.conf" getblockcount
hnsctl --configfile="$run_dir/hnsctl.conf" getbestblockhash
```

Expect `"chain": "regtest"`, zero peers, and a block count of `1` after
`generate 1`. Note the best block hash. Press Ctrl+C in the first terminal,
wait for shutdown, and rerun the same `handshake-node` command there.
Repeat `getblockcount` and `getbestblockhash` in the second terminal. They
should return `1` and the same hash. `--regtestpersist` preserves the block
database in `$run_dir/data/regtest`. Regtest resets that database at startup
by default.

## Configure and run on mainnet

Mainnet synchronizes the public chain using outbound connections to peers.
Start with a separate data directory and a configuration file containing
one long option per line, without the leading `--`. Save the following as
`mainnet.conf`, replace the example password with a strong unique value, and
make the file readable only by the node operator.

```ini
[Application Options]
datadir=~/.handshake-node/mainnet-data
rpclisten=127.0.0.1:12037
rpcuser=operator
rpcpass=replace-with-a-unique-password
metricslisten=127.0.0.1:12039
```

```sh
handshake-node --configfile=./mainnet.conf
```

Settings are applied in order from defaults, the config file, `HANDSHAKE_NODE_`
environment variables, and command-line flags. For example,
`HANDSHAKE_NODE_DEBUGLEVEL` sets `debuglevel`. Use `--configfile` on the
command line and `handshake-node --help` to list options. The node appends
`mainnet` or `regtest` to the selected data and log directories. Keep the
mainnet data directory across restarts and use one node process per database.
The default Linux log path is
`~/.handshake-node/logs/mainnet/handshake-node.log`.

The node discovers mainnet peers through DNS seeds. Use `addpeer=HOST:12038`
to add a known peer alongside discovery or `connect=HOST:12038` to use only
specified peers. To accept connections from outside your network, allow inbound
TCP 12038 through the firewall and forward it at the router if needed. Keep
RPC and metrics on loopback.

### Check peer connections and sync

RPC requires a complete admin (`rpcuser` and `rpcpass`) or limited
(`rpclimituser` and `rpclimitpass`) credential pair. `getpeerinfo` and
`getblockchaininfo` require an admin account in this release. A limited account
can call `getblockcount`. On Linux, the node creates its default TLS certificate
at `~/.handshake-node/rpc.cert`. The following commands prompt for the
operator password.

```sh
for method in getpeerinfo getblockchaininfo; do
  curl -fsS --cacert "$HOME/.handshake-node/rpc.cert" --user operator \
    --header 'Content-Type: application/json' \
    --data "{\"jsonrpc\":\"1.0\",\"id\":1,\"method\":\"$method\",\"params\":[]}" \
    https://127.0.0.1:12037/
  printf '\n'
done
```

Look for connected peers and `"chain": "main"`. Check that `blocks` advances
during initial sync and that the tip approaches the current Handshake chain
height. Use `handshake_chain_current` alongside the peer count and height to
monitor sync.

### Monitor and troubleshoot

The optional Prometheus endpoint serves unauthenticated metrics at `/metrics`.
Scrape it locally with `curl -fsS http://127.0.0.1:12039/metrics` and watch
`handshake_connected_peers`, `handshake_chain_height`, and
`handshake_chain_current`. The node logs startup, listeners, and shutdown.

| Symptom | What to check |
| --- | --- |
| Mainnet shows no peers | Check outbound connectivity to peer TCP ports and verify that DNS seeding is enabled. If you set `connect`, verify that the listed peers are reachable. |
| Height stalls | Check the peer list, logs, and free disk space. Compare height with a trusted mainnet reference to see whether the node has reached the tip. |
| RPC refuses the connection or reports an authentication or TLS error | Check the RPC listener and port, the configured credential pair, and the certificate path on the client. |
| Regtest restarts at height zero | Check for `--regtestpersist` and verify that each run uses the same data directory and an on-disk database. |
| Startup reports an address already in use | Check for another process using the selected port. If you change the RPC port, update the client endpoint too. |

## Mining

A full node can sync, validate, and relay with mining disabled. Enable a mining
mode only when you intend to produce blocks or serve work to other miners.

- **CPU mining.** Continuous CPU mining uses `--generate` and at least one
  `--miningaddr` for the selected network. For a local regtest node, use the
  admin RPC `generate N` to create a fixed number of test blocks on demand.
  This RPC is available on regtest.
- **Stratum mining.** The opt-in Handshake Stratum v1 server serves compatible
  external miners. Configure `stratumlisten`, a network-appropriate `miningaddr`,
  and `stratumuser` and `stratumpass`. The default Stratum port is `12040`.
  A non-loopback listener also requires `stratumallowpublic` and both
  credentials. See the [mining guide](https://github.com/blinklabs-io/handshake-node/blob/v0.5.2/docs/mining.md)
  for the Handshake-specific job format and client requirements.

See the [configuration reference](https://github.com/blinklabs-io/handshake-node/blob/v0.5.2/docs/configuration.md),
[RPC reference](https://github.com/blinklabs-io/handshake-node/blob/v0.5.2/docs/json_rpc_api.md),
and [release downloads](https://github.com/blinklabs-io/handshake-node/releases)
for additional settings and API methods.
