---
title: Quick Start Guide
description: Dingo Quick Start Overview.
---

# Dingo

A Cardano blockchain node written in Go which actively participates in network communications on the Cardano blockchain using the Ouroboros Network Node-to-Node family of mini-protocols.

⚠️ Dingo is a work in progress and is currently under heavy development

<br>

***

This guide covers downloading the Dingo binary and every step needed to run a Dingo node on the Cardano Preview network.

<br>

✅ This guide assumes a typical Linux setup. Please adjust commands and paths as needed.

***

<br>

## Step 1 - Download Dingo Binary
<br>

Download the latest release from the <a href="https://github.com/blinklabs-io/dingo/releases" target="_blank">Dingo releases</a> page.

⚠️ Adjust the version and architecture to match your system.

```
mkdir -p ~/dingo
cd ~/dingo
  wget https://github.com/blinklabs-io/dingo/releases/download/v0.102.0/dingo-v0.102.0-linux-amd64.tar.gz -O - | tar -xz
```

You can verify the binary works by running:

```
./dingo version
```

### Alternative: Install with npm

The `@blinklabs/dingo` package requires Node.js 22 or later and `tar`. It supports Linux, FreeBSD, and macOS on x64/amd64 or arm64. During installation, the package downloads the matching Dingo release and verifies its SHA-256 checksum.

The installer accepts only HTTPS URLs for release assets on its host allowlist. It rejects URLs that contain credentials or use non-443 ports. It also rejects redirects and DNS results that resolve to private or special-use IP addresses.

Install it globally and verify the `dingo` command:

```
npm install --global @blinklabs/dingo
dingo --help
```

After a global installation, use `dingo` instead of `./dingo` in the remaining quick-start commands. To check without a global installation, run:

```
npx @blinklabs/dingo --help
```

***

<br>

## Run a Local Single-node Devnet

Run a local single-node devnet with the downloaded binary:

```
./dingo devnet
```

> 📝 Dingo-generated devnet configuration sets `bindAddr` to `127.0.0.1`, so devnet APIs and listeners accept local connections by default. Change the generated configuration deliberately to enable remote access.

For a global npm installation, run `dingo devnet`. Without a global
installation, use:

```
npx @blinklabs/dingo devnet
```

Without `--data-dir`, Dingo stores the configuration, test keys, and chain
data in a private temporary directory and removes that directory when the
process exits. Each run starts a new chain.

Set `--data-dir` to retain and resume a chain:

```
./dingo devnet --data-dir ./.dingo-devnet
```

Run the same command again to resume the chain. The `--reset` option requires
`--data-dir` and recreates the Dingo-managed state while retaining unrelated
files in the directory:

```
./dingo devnet --data-dir ./.dingo-devnet --reset
```

The first persistent run requires an empty directory. Dingo rejects another
invocation that uses the same directory while the node is running. Use the
bundled keys and network for local testing only. Never use them with real
funds.

Note: Dingo accepts a `--data-dir` under existing symlinked ancestors, but
rejects symlinked or non-directory components in the state path itself,
including a component that another process replaces during setup. An existing
persistent directory must contain Dingo's recognized DevNet marker and version
before Dingo restricts its permissions to owner only. If Dingo cannot recognize
the directory, startup fails and Dingo leaves it unchanged; Dingo does not
adopt arbitrary existing data.

Dingo provides `faucet.skey`, `faucet.vkey`, and `faucet.addr` in the
`cardano/keys/` directory. The bundled `faucet.addr`
(`addr_test1vztc80na8320zymhjekl40yjsnxkcvhu58x59mc2fuwvgkc332vxv`) receives
`900,000` test ADA (`900_000_000_000` lovelace) at genesis for local
transactions.

- For a temporary `./dingo devnet` run, Dingo prints the temporary run
  directory. Its `cardano/keys/` directory contains the faucet files until the
  process exits.
- For `./dingo devnet --data-dir ./.dingo-devnet`, Dingo stores the files in
  `./.dingo-devnet/cardano/keys/`.
- Dingo restricts the faucet files and their directory to owner-only access.

When a persistent devnet resumes without `--reset`, Dingo restores or
refreshes only the faucet files and rewrites the local configuration. It
preserves producer credentials, the existing genesis allocation, and chain
data.

### Devnet node socket

The generated `dingo.yaml` in the devnet state directory contains the actual `socketPath`. Startup also prints the same value as `Node socket: <socketPath>`. Use the printed path or the configured `socketPath` in scripts and tools instead of assuming that `dingo.socket` exists in the current working directory.

On Unix, the node normally uses `dingo.socket` inside the private state directory. If the state directory path is too long for a Unix socket address, Dingo uses a private `0700` directory named `dingo-devnet-<hash>` under the system temporary directory. Dingo removes that fallback directory when a run without `--data-dir` exits; a persistent `--data-dir` reuses the same path for that state.

On Windows, Dingo uses a named pipe derived from a stable hash in the form `\\.\pipe\dingo-devnet-<hash>` instead of a Unix socket. The startup output and generated `socketPath` contain the pipe name.

### Devnet faucet

`dingo devnet` provides a local testing faucet through `--faucet-address <host:port>`. The default is `127.0.0.1:3010`; pass `--faucet-address ""` to disable the listener. This listener belongs only to `dingo devnet` and does not run with a standard `dingo` command.

Fund a devnet address with a JSON `POST /fund` request:

```sh
curl -X POST http://127.0.0.1:3010/fund \
  -H 'Content-Type: application/json' \
  -d '{"address":"addr_test1...","lovelace":100000000}'
```

The request must contain `address` and `lovelace`. The `lovelace` value can be an integer or a decimal string. A successful response has status `200` and the form `{"tx_hash":"..."}`. The faucet waits until the payment is included in a block before returning the response.

| Status | Meaning |
| --- | --- |
| `200` | The payment is in the ledger; the response contains `tx_hash`. |
| `400` | The body is malformed, the address is not a payment address for network magic `42`, or `lovelace` is below the minimum UTxO value. |
| `405` | The request uses a method other than `POST`. |
| `422` | The faucet cannot cover the payment. |
| `500` | The faucet could not build the payment. |
| `502` | The node rejected the payment or returned a response that the faucet cannot use, such as a ledger era other than Conway. |
| `503` | The node is not ready, or the request was cancelled while waiting for an earlier request; retry the request. |
| `504` | The payment was sent but did not reach the ledger in time. It may still land, and Dingo keeps its inputs reserved. |

***

<br>

## Step 2 - Create dingo.yaml Configuration File

For all Dingo v0.102.0 settings, defaults, and environment or command-line
overrides, see the [configuration reference](/guides/dingo/009-configuration-reference/).
Download the release-matched [`dingo.yaml.example`](https://raw.githubusercontent.com/blinklabs-io/dingo/v0.102.0/dingo.yaml.example)
to use as a starting point for your own settings.

Dingo ships with embedded Cardano network configurations for `preview`, `preprod`, `mainnet`, DijkstraNet (`dijkstra`), `prime-mainnet`, `vector-mainnet`, and `vector-testnet`. Select `vector-mainnet` or `vector-testnet` by network name; Dingo includes the required Vector configuration and genesis files, so no external Vector files are required. You do not need to download the embedded configurations separately. Set `network: "dijkstra"` to select DijkstraNet; its network magic is `6`.

Set the network value as follows to select Prime Mainnet:

```yaml
network: "prime-mainnet"
```

Create a `dingo.yaml` file in your dingo directory. The `$HOME` variable will automatically expand to your home directory path:

```
cat <<EOF > ~/dingo/dingo.yaml
# Shared database path for the local blob and metadata stores.
databasePath: "$HOME/dingo/.dingo"

# Storage
plugins:
  storage:
    blob:
      provider: "badger"
      config:
        # Optional Badger data directory. When unset, databasePath applies.
        # dataDir: "$HOME/dingo/.dingo/badger"
    metadata:
      provider: "sqlite"
      config:
        # Optional SQLite data directory. When unset, databasePath applies.
        # dataDir: "$HOME/dingo/.dingo/metadata.db"

  api:
    blockfrost:
      provider: "builtin"
      config:
        port: 0
    mesh:
      provider: "builtin"
      config:
        port: 0
    utxorpc:
      provider: "builtin"
      config:
        port: 0

# Mempool
# plugins.mempool.config.capacity is an optional override.
# Default: 1 MiB for standard/Praos operation. Dingo uses 25 MiB when
# runMode is "leios" or the network is Musashi, including "serve" mode.
# Uncomment and configure capacity to override the automatic default. An
# explicit capacity remains authoritative.
# plugins:
#   mempool:
#     config:
#       capacity: 1048576

# Mithril
mithril:
  aggregatorUrl: ""
  cleanupAfterLoad: true
  enabled: true
  verifyCertificates: true
  # Optional exact artifact identity for a fresh bootstrap only.
  # Mithril v1 uses a snapshot digest; Mithril v2 uses a Cardano database artifact hash.
  # pinnedDigest: ""

# Network
bindAddr: "0.0.0.0"
# Prometheus uses this independent address and defaults to loopback; it does
# not inherit bindAddr. Use --metrics-bind-addr or DINGO_METRICS_BIND_ADDR to
# override it. Set metricsPort to 0 to disable the metrics listener.
metricsBindAddr: "127.0.0.1"
metricsPort: 12798
healthPort: 12799
healthReadyGapSlots: 1000
debugPort: 0
network: "preview"
privateBindAddr: "127.0.0.1"
privatePort: 0
relayPort: 3001
socketPath: "$HOME/dingo/dingo.socket"
# Total NtC connection limit. Dingo ignores non-positive values.
# CLI: --max-ntc-conns; environment: DINGO_MAX_NTC_CONNS
maxNtCConns: 100
# Per-IP NtC connection limit. Dingo ignores non-positive values.
# CLI: --max-ntc-connections-per-ip; environment: DINGO_MAX_NTC_CONNECTIONS_PER_IP
maxNtCConnectionsPerIP: 5

# Storage
barkBaseUrl: ""
barkPort: 0
storageMode: "core"

EOF
```

> 📝 A `privatePort` value of `0` disables the NtC TCP listener while keeping the Unix socket available. Set `privatePort` to a nonzero value when TCP access is required.

> 📝 Leave `debugPort` set to `0` unless profiling is required. `debugPort` controls an optional pprof listener, stays separate from `metricsPort`, and remains disabled at `0`.

> 📝 `healthPort` uses `--health-port` or `DINGO_HEALTH_PORT`; set `healthPort: 0` to disable the health listener. `healthReadyGapSlots` uses `--health-ready-gap-slots` or `DINGO_HEALTH_READY_GAP_SLOTS`.

> 📝 Bark now derives its near tip safety window from the current ledger state. Do not look for or set a manual `barkSecurityWindow` value in this configuration.

> 💡 API servers stay inactive outside `storageMode: "api"`, and a port value of `0` disables that API.

```yaml
midnight:
  # Enable the Midnight gRPC server independently of Midnight indexing.
  # Default: false.
  serverEnabled: false
  # Expose gRPC reflection. Requires serverEnabled. Default: false.
  reflectionEnabled: false
  # Permit plaintext listening on a non-loopback host. A configured TLS
  # certificate and key allow remote TLS exposure without this setting.
  # Default: false.
  allowInsecureRemote: false
  # Must be nonzero when serverEnabled is true. Default: 50051.
  port: 50051
  # Defaults to loopback; an empty value also uses 127.0.0.1.
  host: "127.0.0.1"
  authTokenPolicyId: ""
  authTokenAssetName: ""
storageMode: "api"
plugins:
  api:
    blockfrost:
      provider: "builtin"
      config:
        port: 3000
    mesh:
      provider: "builtin"
      config:
        port: 8080
    utxorpc:
      provider: "builtin"
      config:
        port: 9090
        host: "127.0.0.1"
```

> 📝 The built-in UTxO RPC listener stays on loopback (`127.0.0.1`) by default, even when the root `bindAddr` uses a broader address. Set `plugins.api.utxorpc.config.host` explicitly to expose it on another interface for remote clients.

> 💡 `midnight.serverEnabled: false` keeps the Midnight gRPC listener disabled; setting `midnight.port` alone does not expose it.

> 📝 Set `midnight.authTokenPolicyId` and `midnight.authTokenAssetName` together or leave both unset. A partial pair causes configuration and startup validation to fail. A configured policy ID must be exactly 56 hexadecimal characters (28 decoded bytes). Matching uses the exact policy ID and asset name.

> 💡 Setting `plugins.storage.blob.config.blockCacheSize` and `plugins.storage.blob.config.indexCacheSize` to 0 with `plugins.storage.blob.config.compression: false` uses OS page cache (mmap) instead of BadgerDB's internal caches. This dramatically reduces memory usage. On-disk Badger compression requires a positive `plugins.storage.blob.config.blockCacheSize`; Dingo rejects the configuration when the value is 0.

***

<br>

## Step 3 - Open Network Ports

Configure UFW firewall rules to allow the ports required by Dingo.

> 💡 Tip: UFW stands for Uncomplicated Firewall and is used for managing iptables (netfilter) firewall rules.

To see which ports are currently open:

```
sudo ufw status numbered
```

#### Add Port 3001 for Ouroboros Node-to-Node (NtN) Communication

```
sudo ufw allow 3001/tcp
```

***

<br>

## Step 4 - Bootstrap from Mithril Snapshot

Dingo has a built-in Mithril client that downloads and loads a snapshot automatically. This saves hours of sync time compared to replaying the chain from genesis.

Run the following command from your `~/dingo` directory:

```
cd ~/dingo
./dingo mithril sync --config ~/dingo/dingo.yaml
```

> 📝 Check `http://127.0.0.1:12799/health` or `http://127.0.0.1:12799/healthz` for liveness and `http://127.0.0.1:12799/readyz` for readiness. The `/health` and `/healthz` checks use liveness checks, including event-loop responsiveness, rather than readiness-only checks. The `/readyz` check requires the configured tip-gap condition and database readiness. For block producers, it also requires a running forger with usable forging credentials, including remote KES readiness where applicable. It reports unready while the tip gap is unknown or outside `healthReadyGapSlots`. The container health check uses `/health`, not the metrics endpoint. The health listener remains available while `dingo mithril sync` runs.

> 📝 `mithril.downloadMaxTransientRetries` controls retries for transient bootstrap download failures such as TLS timeouts, HTTP 429 responses, and HTTP 5xx responses. The example uses the default value of `10`.

Dingo will:
1. Download the latest Mithril snapshot for your configured network
2. Verify the certificate chain
3. Load the snapshot into the database

This takes approximately 20-30 minutes depending on your system and network speed.

> 📝 If you skip this step, Dingo will sync from genesis when started, which takes significantly longer.

***

<br>

## Step 5 - Start Dingo

Once the Mithril snapshot has loaded, start the node:

```
cd ~/dingo
./dingo serve --config ~/dingo/dingo.yaml
```

You should see log output showing the node connecting to peers and syncing the remaining blocks to reach the chain tip.

***

<br>

#### Interested in running Dingo as a systemd service?

Using a systemd service automatically starts Dingo when your system boots and restarts it if it exits unexpectedly.
[See the guide on creating a startup service for Dingo](../003-create-start-up-service).

***

<br>

### Congratulations! Your Dingo node is now running.

[Learn how to interact with Dingo using the Cardano CLI](../004-using-dingo-with-cardano-cli).


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
