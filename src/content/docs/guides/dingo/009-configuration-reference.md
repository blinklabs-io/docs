---
title: Dingo v0.104.1 Configuration Reference
description: Complete, release-specific Dingo v0.104.1 configuration reference and example.
---

This page covers the configuration shipped with Dingo v0.104.1. The complete
field reference, including descriptions, defaults, environment variables,
command-line flags, provider settings, and deployment patterns, is in the
release-matched [`dingo.yaml.example` file](https://raw.githubusercontent.com/blinklabs-io/dingo/v0.104.1/dingo.yaml.example).
The same file is available in the [Dingo v0.104.1 source](https://github.com/blinklabs-io/dingo/blob/v0.104.1/dingo.yaml.example).

The example has no active settings. Leave values commented to use Dingo's
built-in defaults; uncomment a setting only when you want to override its
default. Do not copy a configuration file from a different Dingo release
without checking the release's example, because available fields and behavior
can change.

## Configuration precedence

Dingo resolves a setting from the command line first, then environment
variables, the YAML file, and finally the built-in default. CLI flag and
environment variable names are documented alongside the fields in the
example. See [Node Configuration and Storage Modes](/guides/dingo/005-node-configuration/)
for the main runtime choices.

## Configuration areas

| Area | Main settings | Purpose |
| --- | --- | --- |
| Network and paths | `network`, `networkMagic`, `cardanoConfig`, `topology`, `databasePath`, `socketPath`, `socketMode` | Select a Cardano network and locate node, topology, data files, and the node-to-client socket mode. |
| Listeners and diagnostics | `bindAddr`, `privateBindAddr`, `relayPort`, `privatePort`, `metricsBindAddr`, `metricsAuthToken`, `metricsPort`, `healthPort`, `debugPort`, `debugBindAddr`, `trustedNtCIdleTimeout`, `debugMutexProfileFraction`, `debugBlockProfileRate`, `tracing`, `tracingEndpoint`, `tracingServiceName`, `tracingSampleRatio`, `tracingAlwaysSamplePools`, `localStateQueryViewMaxLifetime` | Configure node and private listeners, metrics, health probes, profiling, tracing, and LocalStateQuery snapshot lifetime. |
| Logging and TLS | `logging`, `tlsCertFilePath`, `tlsKeyFilePath`, `api.tls` | Select log output and secure supported API or Bark listeners. |
| Storage and APIs | `storageMode`, `plugins.storage`, `plugins.mempool`, `plugins.api`, `corsAllowedOrigins` | Choose stored history, storage providers, transaction ordering, and application APIs. |
| Consensus and plugin selection | `plugins.consensus` | Select the consensus provider used by the node. |
| Plugin store and trust | `pluginStore`, `pluginStore.trust` | Install, validate, and authorize external plugins. |
| Bootstrap and synchronization | `mithril`, `mithril.downloadMaxBytes`, `mithril.windowChunks`, `mithril.downloadWorkers`, `mithril.signer`, `mithril.server`, `mithril.server.aggregator`, `genesisBootstrap`, `genesisBootstrap.corroborationPeers`, `genesisBootstrap.chainSyncJumping`, `genesisBootstrap.controlGroups`, `intersectTip`, `immutableDbPath`, `chainsync`, `validateHistorical`, `strictUtxoValidation` | Configure snapshot or genesis bootstrap, synchronization, and historical validation. |
| Peer management | `targetNumberOfKnownPeers`, `targetNumberOfEstablishedPeers`, `targetNumberOfActivePeers`, `targetNumberOfRootPeers`, `activePeersTopologyQuota`, `activePeersGossipQuota`, `activePeersLedgerQuota`, `inboundWarmTarget`, `inboundHotQuota`, `inboundMinTenure`, `inboundHotScoreThreshold`, `inboundPruneAfter`, `inboundDuplexOnlyForHot`, `inboundCooldown`, `txSubmissionMaxPerSecond` | Set peer targets, source quotas, inbound peer policy, and transaction submission limits. |
| Block production and ledger rules | `blockProducer`, `blockProducerPools`, `shelley*`, `forge*`, `validateForgedBlock`, `minPoolMargin`, `pledgeLeverage*`, `fullPotRewards*`, `delegatorInactivity*`, `ledgerApplyRowBatchingEnabled`, `ledgerPrefetchAheadEnabled`, `ledgerValidateAheadEnabled` | Configure forging keys, multiple pool identities, safety thresholds, and optional ledger behaviors. |
| Archives and database lifecycle | `bark*`, `historyExpiry`, `databaseLifecycle` | Serve or consume archive data, expire local history, and manage snapshots. |
| Optional indexes and diagnostics | `midnight`, `midnight.authTokenPolicyId`, `midnight.authTokenAssetName`, `tokenRegistry`, `tokenRegistry.manifestUrl`, `tokenRegistry.trustedManifestKey`, `tokenRegistry.allowRollback`, `koiosParity`, `cache`, `skipRewardLiveStakeBackfillCheck` | Configure optional indexing, authenticated registry refresh, parity diagnostics, caching, and startup validation. |

### Known peer target

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Known peer target | `targetNumberOfKnownPeers` | `--target-known-peers` | — | `150` by default. `0` selects the default, and `-1` means unlimited. Dingo counts cold, warm, and hot peers together toward the target. When the total exceeds the configured target, Dingo removes only cold peers. |

### Relay port

The release-matched example documents the YAML setting `relayPort`. Dingo uses the
configured relay port for inbound relay connections and as the outbound source
port for connection attempts. Outbound connections therefore originate
from the configured port, allowing remote peers to reuse them as duplex
connections and reducing duplicate outbound connections.

### Dingo native transaction submission

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Per peer transaction submission rate | `txSubmissionMaxPerSecond` | `--tx-submission-max-per-second` | `DINGO_TX_SUBMISSION_MAX_PER_SECOND` | `100` when unset. Limits inbound TxSubmission offers accepted from each peer per second. Set `0` to disable the limiter. Dingo rejects negative values during configuration validation. |

### Cardano node transaction submission

Set these keys in the Cardano node configuration file. Dingo does not expose
these keys through a native CLI flag or environment variable.

| Setting | Cardano node configuration key | Default and behavior |
| --- | --- | --- |
| Transaction submission logic (legacy key) | `TxSubmissionLogicVersion` | This legacy Cardano node key remains accepted. The embedded Musashi configuration sets it to `TxSubmissionLogicV2`. |
| Transaction submission logic (envelope key) | `Configuration.Network.TxSubmissionLogic` | Accepts exactly the string `V1` or a mapping containing a `V2` object. Dingo does not parse settings inside the `V2` object. |

### Cardano node envelope configuration (Versions 2 through 5)

Dingo accepts both the existing flat Cardano node configuration and envelope
Versions 2 through 5. A document with a top-level `Version` or `Configuration`
key uses the envelope format and must include both keys. The `Version` value must
be an integer from `2` through `5`; values outside that range remain unsupported.
The `Configuration` value and each supported section must be objects. The
supported sections map their fields to the corresponding Cardano node settings:

- `Configuration.Protocol` supplies protocol settings, including genesis file
  paths and hashes.
- `Configuration.Testing` supplies testing genesis settings and hard fork
  overrides.
- `Configuration.Consensus` supplies consensus settings such as
  `ConsensusMode`.
- `Configuration.Network` supplies network settings. Same-name fields remain
  in this section, including `PeerSharing`.

```yaml
Version: 5
Configuration:
  Protocol:
    ByronGenesisFile: byron-genesis.json
    DijkstraGenesisFile: dijkstra-genesis.json
    DijkstraGenesisHash: dijkstra-genesis.hash
  Consensus:
    ConsensusMode: GenesisMode
  Network:
    PeerSharing: false
    DeadlineTargetNumberOfRootPeers: 7
    TxSubmissionLogic: V1
```

Cardano node `11.3.0` ships a mainnet configuration with Version `4`, and
Cardano node `12.0.0` ships a mainnet configuration with Version `5`; Dingo
accepts both shipped mainnet configurations.

The four `Configuration.Network.DeadlineTargetNumberOf*Peers` fields map to the
existing `TargetNumberOf*Peers` settings:

- `DeadlineTargetNumberOfRootPeers` maps to `TargetNumberOfRootPeers`.
- `DeadlineTargetNumberOfKnownPeers` maps to `TargetNumberOfKnownPeers`.
- `DeadlineTargetNumberOfEstablishedPeers` maps to
  `TargetNumberOfEstablishedPeers`.
- `DeadlineTargetNumberOfActivePeers` maps to `TargetNumberOfActivePeers`.

The flat format remains valid and continues to use its existing top-level
fields. The envelope must contain an integer `Version` from `2` through `5` and
an object in `Configuration`. Each supported section must also contain an
object. Dingo rejects an envelope that omits either required key or gives a
required value a different shape. Dingo also rejects duplicate keys in the
envelope root,
`Configuration`, or supported sections, including duplicates that resolve to the
same flat field, such as `TargetNumberOfRootPeers` and
`DeadlineTargetNumberOfRootPeers`. Dingo treats both
`Configuration.Network.TxSubmissionLogic` and the legacy
`TxSubmissionLogicVersion` key as duplicate settings because they target the
same effective transaction submission setting and rejects them together. The
envelope does not add support for unrelated or unknown Cardano node settings.

For envelope Version `5`, `Configuration.Protocol.DijkstraGenesisFile` and
`Configuration.Protocol.DijkstraGenesisHash` are both required and must be
non-empty string scalars. When neither Protocol key is present, Dingo reads both
values from `Configuration.Testing` and still requires both. The fallback applies
only when neither Protocol key is present. Versions `2` through `4` retain the
existing optional Dijkstra genesis behavior and read the values from
`Configuration.Testing` when present.

### Consensus provider

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Consensus provider | `plugins.consensus.provider` | `--consensus` | `DINGO_PLUGINS_CONSENSUS_PROVIDER` | `praos` by default. Selects the consensus provider used for header validation, chain comparison, and leader scheduling. Operators can select `tachys` for Babbage or Conway-shaped configurations. Tachys rejects Genesis or Mithril bootstrap, Leios mode, a Dijkstra start or transition, missing Shelley genesis configuration, nonzero Shelley-through-Babbage hard-fork epochs, and `activeSlotsCoeff` values other than `1/1`. |

Dingo records the selected provider's database identity in the data directory
and rejects startup when the stored identity differs from the selected provider.
Praos is the default provider. For compatibility with legacy Praos databases,
an unmarked nonempty database is accepted when the selected identity is
`praos/v1`, and Dingo records that identity on success. Other selected identities
reject an unmarked nonempty database; selecting Tachys for a Praos-identified
database also fails. An empty database can adopt the selected provider identity
before chain data import.

### External plugin store

The plugin store manages signed external plugins installed with `dingo plugin`.
The node uses `plugins.lock` to select the installed plugin and verify its files
before startup.

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Plugin directory | `pluginStore.dir` | `--plugin-dir` | `DINGO_PLUGIN_STORE_DIR` | `.dingo-plugins`. Stores installed plugins under `<dir>/<name>/<digest>/`. |
| Plugin lock file | `pluginStore.lockFile` | `--plugin-lock-file` | `DINGO_PLUGIN_STORE_LOCK_FILE` | `<dir>/plugins.lock`. Pins each installed plugin's repository reference, release version, signed index digest, installed executable and `manifest.json` SHA-256 hashes, platform, and granted permissions. |
| Allow development plugins | `pluginStore.allowDev` | `--plugin-allow-dev` | `DINGO_PLUGIN_STORE_ALLOW_DEV` | `false`. Allows `file://` providers and unlocked hand-configured external providers for development. |
| Sigstore trusted root | `pluginStore.trust.trustedRoot` | `--plugin-trusted-root` | `DINGO_PLUGIN_STORE_TRUSTED_ROOT` | The public-good root fetched over TUF. Set a local `trusted_root.json` for offline signature verification. |
| Trusted plugin identities | `pluginStore.trust.identities` | YAML only | — | Blink Labs release workflow by default. Each identity supplies an issuer and a certificate subject pattern that must match in full. |

At startup, Dingo rejects an external plugin when its lock entry is missing, its
files or hashes do not match the lock, its store path is unsafe, or its selection
is unpinned. Set `pluginStore.allowDev` explicitly to permit
development providers that do not use the signed lock-based installation flow.

### Mempool capacity

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Mempool capacity | `plugins.mempool.config.capacity` | — | — | `1 MiB` (`1048576` bytes) for standard modes and Praos. When Dingo uses the default capacity for Leios or Musashi, it selects `25 MiB` (`26214400` bytes) only when the current committee can reach the Leios quorum; Dingo uses `1 MiB` when the committee cannot reach quorum or Dingo cannot resolve quorum. When YAML or the provider supplies capacity, Dingo uses that value instead of these defaults and does not change it with committee quorum. |

### Ledger processing

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Ledger row batching | `ledgerApplyRowBatchingEnabled` | `--ledger-apply-row-batching-enabled` | `DINGO_LEDGER_APPLY_ROW_BATCHING_ENABLED` | `false` (off). In core storage mode, Dingo applies multi-row batching to eligible unvalidated block deltas. Dingo forwards this setting to `serve` and `dingo load`; API mode already uses batching. This setting does not affect consensus. |
| Ledger prefetch ahead | `ledgerPrefetchAheadEnabled` | `--ledger-prefetch-ahead-enabled` | `DINGO_LEDGER_PREFETCH_AHEAD_ENABLED` | `true` (enabled). For validated blocks, Dingo prefetches the next block's input UTxOs from a read-only transaction while the current block applies. Disabling this setting also disables validation ahead. This setting does not affect consensus. |
| Ledger validation ahead | `ledgerValidateAheadEnabled` | `--ledger-validate-ahead-enabled` | `DINGO_LEDGER_VALIDATE_AHEAD_ENABLED` | `true` (enabled). Dingo verifies witness signatures for validated blocks before block application uses them. This setting requires `ledgerPrefetchAheadEnabled`; disabling prefetch also disables validation ahead. This setting does not affect consensus. |
| Live UTxO block cache size | `ledgerUtxoBlockCacheSize` | `--ledger-utxo-block-cache-size` | `DINGO_LEDGER_UTXO_BLOCK_CACHE_SIZE` | `0` by default selects Badger's `256 MiB` block-cache default. Set a byte count to tune the live UTxO set. Dingo applies the value each time it opens the live UTxO set, including node, load, Mithril, and database-lifecycle operations. Negative values are invalid. This setting is separate from `plugins.storage.blob.config.blockCacheSize`. |
| Live UTxO memtable size | `ledgerUtxoMemTableSize` | `--ledger-utxo-mem-table-size` | `DINGO_LEDGER_UTXO_MEM_TABLE_SIZE` | `0` by default selects Badger's `64 MiB` memtable default. Set a byte count to tune the live UTxO set. A nonzero value must be at least `6,990,507` bytes; negative values are invalid. Dingo applies the value each time it opens the live UTxO set, including node, load, Mithril, and database-lifecycle operations. This setting is separate from `plugins.storage.blob.config.memTableSize`. |
| Blockfetch low watermark | `blockfetchLowWatermarkEnabled` | `--blockfetch-low-watermark-enabled` | `DINGO_BLOCKFETCH_LOW_WATERMARK_ENABLED` | `false` (off). When enabled while the header is far from the peer tip, Dingo starts blockfetch after one queued blockfetch header range instead of waiting for four. The setting leaves header queue capacity unchanged and does not affect consensus. |

The live UTxO size settings control the Badger store for the live set, not the
separate blob-storage provider caches under `plugins.storage.blob.config`.
`GOMEMLIMIT` only sets a soft target for the Go runtime; it does not replace
these byte settings.

### Metrics listener

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Metrics bind address | `metricsBindAddr` | `--metrics-bind-addr` | `DINGO_METRICS_BIND_ADDR` | `127.0.0.1`. This address is independent of `bindAddr` and defaults to loopback. Set it explicitly to a wildcard or remotely reachable address when a scraper runs outside the container or host. |
| Metrics authentication token | `metricsAuthToken` | — | `DINGO_METRICS_AUTH_TOKEN` | Dingo accepts the legacy value for compatibility but ignores it; it has no effect. Metrics endpoints accept anonymous requests. Dingo provides no CLI flag because process arguments can be visible to other users. |
| Metrics port | `metricsPort` | `--metrics-port` | — | `12798` by default. Set it to `0` to disable the Prometheus listener. |
| Leader schedule endpoint | `leaderScheduleEndpoint` | `--leader-schedule-endpoint` | `DINGO_LEADER_SCHEDULE_ENDPOINT` | `false` by default. Enabling this setting registers `GET /leader/schedule` on the metrics HTTP listener. |

When `leaderScheduleEndpoint` is enabled, `GET /leader/schedule` returns persisted leader schedules for local producer pools as `{"schedules":[...]}`. Dingo uses the current ledger epoch when `epoch` is omitted; use `?epoch=N` to select a specific epoch. When the setting is disabled, Dingo does not register the route, so requests return HTTP `404`. Dingo returns HTTP `400` for malformed or repeated `epoch` parameters, HTTP `503` when runtime or lifecycle sources are unavailable, HTTP `404` when no persisted schedule exists for the selected epoch, and HTTP `500` for storage failures.

### Tracing

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Tracing collector endpoint | `tracingEndpoint` | `--tracing-endpoint` | `DINGO_TRACING_ENDPOINT` | Empty by default. Set an OTLP HTTP collector URL to enable tracing. When empty, the `tracing` setting controls tracing and the standard `OTEL_EXPORTER_OTLP_*` environment variables select the destination. |
| Tracing service name | `tracingServiceName` | `--tracing-service-name` | `DINGO_TRACING_SERVICE_NAME` | Empty by default. Sets the service name for exported telemetry. Dingo uses the configured value first, then `OTEL_SERVICE_NAME`, then `dingo`. |
| Tracing sample ratio | `tracingSampleRatio` | `--tracing-sample-ratio` | `DINGO_TRACING_SAMPLE_RATIO` | `1` by default. Set a value from `0` through `1`, inclusive. Dingo rejects values outside this range during configuration validation. |
| Always sampled stake pools | `tracingAlwaysSamplePools` | `--tracing-always-sample-pools` | `DINGO_TRACING_ALWAYS_SAMPLE_POOLS` | Dingo uses an empty list by default. Set stake pool IDs as Bech32 values, including uppercase Bech32, or as 56-character hexadecimal key hashes. Dingo samples blocks from listed pools regardless of `tracingSampleRatio`. |
| OpenTelemetry service name | — | — | `OTEL_SERVICE_NAME` | Dingo uses this value when `tracingServiceName` is empty. |
| OpenTelemetry resource attributes | — | — | `OTEL_RESOURCE_ATTRIBUTES` | Dingo applies these attributes to exported telemetry. Malformed entries produce a warning without failing startup. |
| OpenTelemetry log exporter | — | — | `OTEL_LOGS_EXPORTER` | An unset or empty variable, or `none`, disables OTLP log export. A valid exporter value enables optional OTLP log export. Invalid exporter configuration produces a warning without stopping startup, and stdout logging remains available. |
| OpenTelemetry metric exporter | — | — | `OTEL_METRICS_EXPORTER` | An unset or empty variable, or `none`, disables OTLP metric export. A valid exporter value enables optional OTLP export of the Prometheus registry. Invalid exporter configuration produces a warning without stopping startup; the Prometheus `/metrics` endpoint remains available. |

### Debug profiling

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Mutex profile sampling fraction | `debugMutexProfileFraction` | `--debug-mutex-profile-fraction` | `DINGO_DEBUG_MUTEX_PROFILE_FRACTION` | `0` (off). A nonzero value samples mutex contention events for the pprof mutex profile. Dingo applies the setting only when `debugPort` is nonzero; the setting does not enable pprof by itself. |
| Block profile sampling rate | `debugBlockProfileRate` | `--debug-block-profile-rate` | `DINGO_DEBUG_BLOCK_PROFILE_RATE` | `0` (off). A nonzero value samples blocking events for the pprof block profile. Dingo applies the setting only when `debugPort` is nonzero; the setting does not enable pprof by itself. |

### Unix socket permissions

| Setting | YAML key | CLI flag | Environment variable | Default and validation |
| --- | --- | --- | --- | --- |
| Node-to-client socket mode | `socketMode` | `--socket-mode` | `CARDANO_SOCKET_MODE` | `0600` (owner only), regardless of the process umask. Enter an octal permission mode. On Unix, Dingo rejects modes that permit writes by other users. The parent directory for a managed pathname socket must belong to the current user or root. Dingo accepts group or other writable access only when the sticky bit is set; it rejects a writable parent without the sticky bit. Set the sticky bit with `chmod +t` or remove group or other write access. Linux abstract sockets retain their platform behavior; Windows skips the Unix write restriction. |

### DMQ configuration

| Setting | YAML key | CLI flag | Environment variable | Default | Validation and behavior |
| --- | --- | --- | --- | --- | --- |
| Enabled | `dmq.enabled` | `--dmq-enabled` | `DINGO_DMQ_ENABLED` | `false` | Boolean value; `false` disables the setting. |
| Topic | `dmq.topic` | `--dmq-topic` | `DINGO_DMQ_TOPIC` | `mithril` | When enabled, Dingo requires the value `mithril`; no other value is valid. |
| Network magic | `dmq.networkMagic` | `--dmq-network-magic` | `DINGO_DMQ_NETWORK_MAGIC` | Derived from the topic and Cardano network when unset. | When omitted, Dingo derives the value from the topic and Cardano network. An explicit value overrides the derived value. Set it when the Cardano network has no default for the topic. |
| Socket path | `dmq.socketPath` | `--dmq-socket-path` | `DINGO_DMQ_SOCKET_PATH` | `dingo-dmq.socket` | When enabled, Dingo requires a nonempty value different from the Cardano `socketPath`. |
| Socket mode | `dmq.socketMode` | `--dmq-socket-mode` | `DINGO_DMQ_SOCKET_MODE` | `0600` (owner only), regardless of the process umask. Enter an octal permission mode. On Unix, Dingo rejects modes that permit writes by other users. |
| Message TTL | `dmq.messageTtl` | `--dmq-message-ttl` | `DINGO_DMQ_MESSAGE_TTL` | `1800` seconds | When enabled, Dingo requires a positive value no greater than `9223372036` seconds. |
| Minimum pool message interval | `dmq.minPoolMessageInterval` | `--dmq-min-pool-message-interval` | `DINGO_DMQ_MIN_POOL_MESSAGE_INTERVAL` | `60` seconds | `0` disables pacing. A positive integer sets the minimum interval, in seconds, between announcements from one pool. Dingo rejects values greater than `9223372036` seconds. |
| Maximum mempool size | `dmq.maxMempoolSize` | `--dmq-max-mempool-size` | `DINGO_DMQ_MAX_MEMPOOL_SIZE` | `128` MB | When enabled, Dingo requires a positive value no greater than `8796093022207` MB. |
| N2N peer port | `dmq.n2nPort` | `--dmq-n2n-port` | `DINGO_DMQ_N2N_PORT` | `0` | `0` disables the N2N peer port. A nonzero value activates DMQ node-to-node listening and peer management when `dmq.maxPeers` is also nonzero. |
| IPv4 peer listener address | `dmq.listenAddress` | `--dmq-listen-address` | `DINGO_DMQ_LISTEN_ADDRESS` | `0.0.0.0` | When `dmq.n2nPort` is nonzero, Dingo requires an IPv4 literal when this field is set. |
| IPv6 peer listener address | `dmq.listenIpv6Address` | `--dmq-listen-ipv6-address` | `DINGO_DMQ_LISTEN_IPV6_ADDRESS` | `::` | When `dmq.n2nPort` is nonzero, Dingo requires an IPv6 literal when this field is set. |
| DMQ peer topology file | `dmq.topologyFile` | `--dmq-topology-file` | `DINGO_DMQ_TOPOLOGY_FILE` | Unset | When configuration sets this field, the path must contain no `..` traversal and identify an existing regular file. Dingo loads and validates the file before opening the DMQ socket. |
| Minimum DMQ peers | `dmq.minPeers` | `--dmq-min-peers` | `DINGO_DMQ_MIN_PEERS` | `3` | Dingo requires `dmq.minPeers <= dmq.maxPeers`; `0` allows no required outbound peers. Only outbound or dialed peers count toward this minimum; inbound sessions cannot satisfy it. |
| Maximum DMQ peers | `dmq.maxPeers` | `--dmq-max-peers` | `DINGO_DMQ_MAX_PEERS` | `10` | Dingo requires `dmq.minPeers <= dmq.maxPeers`; `0` allows no peers when `minPeers` is also `0`. This is the total connection capacity for inbound and outbound peers. Dingo reserves capacity for outbound peers using the larger of `minPeers` and local-root valency, capped at `maxPeers`. |

Dingo validates these six peer settings when DMQ starts. With `dmq.n2nPort: 0`,
Dingo skips listener address validation. When `dmq.n2nPort` is nonzero, each
configured listener address must use its matching IP version. When both
`dmq.n2nPort` and `dmq.maxPeers` are nonzero, Dingo listens on the configured
IPv4 and IPv6 addresses and maintains peers within `dmq.minPeers` and
`dmq.maxPeers`. A configured topology supplies peers to the manager, which
attempts local roots before public roots; the enabled topic can also discover
ledger relay peers through its DNS SRV prefix. When either `dmq.n2nPort` or
`dmq.maxPeers` is `0`, Dingo accepts or dials no peers.

DMQ derives the inbound admission limit from the capacity remaining after it
reserves the larger of `dmq.minPeers` and the local roots' total valency, capped
at `dmq.maxPeers`. The limit applies only to inbound sessions; Dingo still counts
only outbound or dialed peers toward `dmq.minPeers`. Dingo does not expose this
derived limit as a `dmq.maxInbound` YAML key, CLI flag, or environment variable.
If the outbound reserve consumes all `dmq.maxPeers`, Dingo refuses inbound peers.

When configuration sets `dmq.topologyFile`, Dingo applies these topology rules
before it opens the DMQ socket:

- The file must be a JSON object no larger than `10 MiB`. Dingo rejects malformed
  JSON, JSON `null`, and object keys that differ only by case.
- Each `localRoots` or `publicRoots` access point must have a nonempty host and a
  port from `1` through `65535`. Dingo trims host whitespace and IPv6 brackets.
- A root uses `valency`, or `hotValency` as an alias when `valency` is absent.
  `valency` takes precedence when both appear. `warmValency` defaults to
  `valency` and must be greater than or equal to it. A valency may exceed the
  number of access points.
- Dingo counts each distinct host and port once. Hostname comparison ignores
  case and a trailing dot; Dingo canonicalizes IP literals without resolving
  hostnames.
- When `bootstrapPeers` or `peerSnapshotFile` contains a value, Dingo warns and
  ignores both fields. Dingo also ignores `useLedgerAfterSlot`.

Dingo logs the distinct peer count after loading the file and warns when the
topology names no peers. An invalid topology causes startup to fail before the
DMQ socket opens.

### ImmutableDB source

The `immutableDbPath` setting and the positional input to `dingo load` accept a
local directory or a remote URL. Remote sources require an `https://` URL;
`http://` works only for loopback hosts, and Dingo rejects non-loopback HTTP.
For HTTPS sources, Dingo rejects private or special-use destinations for the
initial URL, every redirect, and each dial-time DNS resolution. Dingo ignores
ambient HTTP proxy settings for remote imports.
Remote roots provide `tip.json` and numbered `.chunk`, `.primary`, and
`.secondary` files as chunk triads. Dingo rejects mismatched or incomplete
published chunk data. Dingo derives aggregate limits for transfer bytes, cache
and staging, free-space reserves, and concurrency from the requested chunk
range. Dingo reports an error and fails the import when a limit is exceeded or
available free space is insufficient. It then removes staging files after the
failure. For a remote import, if trusted replay or processing fails after
copied immutable blocks advance beyond the ledger-applied tip, Dingo rewinds
the unapplied blocks to that tip before returning the original error. Staging
cleanup therefore does not leave unapplied immutable blocks ahead of the
ledger tip. If the storage backend refuses the rewind, Dingo returns both the
original and rewind errors, and the database requires recovery before another
load. See the bootstrap and data maintenance guide for the remote source,
chunk, and integrity requirements.

Dingo supports ledger-state imports for Conway and later eras, and for eligible
clean Babbage snapshots. Dingo accepts a Babbage snapshot only when it has no
pending protocol-parameter update, instantaneous-reward or genesis-delegation
effects, and Dingo can read its pre-Conway contents. When node configuration is
available, the snapshot's genesis delegates must match the Shelley genesis.
Dingo rejects pre-Conway snapshots that fail these checks with
`ErrPreConwaySnapshotUnsupported` before it writes ledger state. See the
bootstrap and data maintenance guide for the fresh Mithril replay path.

### Historical validation and ledger-state imports

| Setting | YAML key | CLI flag | Environment variable | Default and validation |
| --- | --- | --- | --- | --- |
| Historical validation | `validateHistorical` | `--validate-historical` | `CARDANO_VALIDATE_HISTORICAL` | `false`. When false, Dingo skips full historical validation. However, Dingo still checks non-trusted peer-sourced historical blocks against inbound envelope rules and operational-certificate counter rules. Trusted replay and Mithril-certified history skip those specific checks. |

### Genesis bootstrap corroboration

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Corroborating peers | `genesisBootstrap.corroborationPeers` | `--genesis-bootstrap-corroboration-peers` | `DINGO_GENESIS_BOOTSTRAP_CORROBORATION_PEERS` | `0` by default, which disables the corroboration gate. Set a positive value to explicitly enable the required corroboration behavior. |
| ChainSync Jumping | `genesisBootstrap.chainSyncJumping` | `--genesis-csj` | `DINGO_GENESIS_CSJ` | `true` by default. Dingo uses ChainSync Jumping while Genesis selection is active. |
| Genesis control groups | `genesisBootstrap.controlGroups` | — | — | Dingo no longer supplies network-specific control groups implicitly. Configure this field explicitly to use a fixed control-group set. |

For Musashi, a Cardano node configuration with `ConsensusMode: PraosMode`
disables Genesis chain selection, even when `genesisBootstrap` is enabled and
the node starts from origin without an intersection point. Dingo follows the
Cardano configuration in this case instead of applying Genesis density,
corroboration, or patience selection.

### UTxO RPC provider

Configure the host explicitly when a deployment must accept UTxO RPC
connections from another host or interface.

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Host | `plugins.api.utxorpc.config.host` | — | — | `127.0.0.1` by default. Remote access or access from outside loopback requires an explicit host. |

### Blockfrost provider

The built-in Blockfrost provider listens on loopback by default. Read-only API
requests are not subject to the Blockfrost mutation admission limits.

| Setting | YAML key | CLI flag | Environment variable | Default and validation |
| --- | --- | --- | --- | --- |
| Host | `plugins.api.blockfrost.config.host` | — | — | `127.0.0.1` by default. An explicitly empty value uses the root `bindAddr`; set a host to expose the provider on another interface. |
| Authentication token | `plugins.api.blockfrost.config.authToken` | — | — | Dingo accepts the legacy value for compatibility but ignores it; it has no effect. The setting is not required, and transaction submission and evaluation accept anonymous requests. |
| Total concurrent mutations | `plugins.api.blockfrost.config.maxConcurrentMutations` | — | — | `0` or unset by default, which disables the global bound. Set a positive value to limit transaction submission and evaluation across the provider. |
| Concurrent mutations per client | `plugins.api.blockfrost.config.maxConcurrentMutationsPerClient` | — | — | `0` or unset by default, which disables the per client bound. Set a positive value to limit work from one remote address. When `maxConcurrentMutations` is positive, this value cannot exceed it; a positive per client cap can also be used with an unlimited global cap. |
| Total concurrent pool lists | `plugins.api.blockfrost.config.maxConcurrentPoolLists` | — | — | `0` or unset by default, which disables the global bound for `GET /api/v0/pools` and `GET /api/v0/pools/retiring`. Set a positive value to limit active and retiring pool-list requests across the provider. |
| Concurrent pool lists per client | `plugins.api.blockfrost.config.maxConcurrentPoolListsPerClient` | — | — | `0` or unset by default, which disables the per client bound for `GET /api/v0/pools` and `GET /api/v0/pools/retiring`. Set a positive value to limit pool-list work from one remote address. When `maxConcurrentPoolLists` is positive, this value cannot exceed it; a positive per client cap can also be used with an unlimited global cap. |

Before reading the request body, the provider applies each configured positive
mutation limit. For pool-list requests, the provider also applies each
configured positive pool-list limit to `GET /api/v0/pools` and
`GET /api/v0/pools/retiring`. When concurrent work reaches an enabled global or
per-client limit, the provider returns HTTP `429` with `Retry-After: 1` without
reading the body.

### Shared outbound HTTP user agent

The shared outbound HTTP user agent has no YAML key or CLI flag.

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Shared HTTP user agent | — | — | `DINGO_HTTP_USER_AGENT` | `dingo/<version> (<GOOS>/<GOARCH>)` by default. Dingo uses a valid value from this environment variable when set and ignores an invalid value. Component-specific `userAgent` settings for off-chain metadata and token registry take precedence. |

### LocalStateQuery snapshot lifetime

| Setting | YAML key | CLI flag | Environment variable | Default | Validation and behavior |
| --- | --- | --- | --- | --- | --- |
| Maximum lifetime of an acquired ledger snapshot | `localStateQueryViewMaxLifetime` | `--local-state-query-view-max-lifetime` | `DINGO_LOCAL_STATE_QUERY_VIEW_MAX_LIFETIME` | `5m` | Use a positive duration string, such as `5m`. Dingo rejects an invalid, zero, or negative value during startup or configuration validation. After the maximum lifetime, Dingo closes the held snapshot. The next query reopens it at the acquired point and answers from that snapshot; tip acquires use their snapshotted tips. If a rollback removes the acquired point or retention pruning removes it, Dingo cannot reopen the snapshot and closes the connection. |

### Trusted local node-to-client idle timeout

| Setting | YAML key | CLI flag | Environment variable | Default and validation |
| --- | --- | --- | --- | --- |
| Trusted local node-to-client idle timeout | `trustedNtCIdleTimeout` | `--trusted-ntc-idle-timeout` | `DINGO_TRUSTED_NTC_IDLE_TIMEOUT` | `0` disables the trusted-local node-to-client idle limit. A positive duration enables the limit. Dingo rejects a negative value during configuration validation. |

### Mithril synchronization and backend

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Managed Mithril synchronization | `mithril.enabled` | `--mithril-enabled` | `DINGO_MITHRIL_ENABLED` | `false` (off). In `serve` with core storage, Dingo can synchronize from a certified Mithril v2 tip and falls back to Ouroboros synchronization when managed Mithril synchronization fails. The one-shot `dingo mithril sync` command works regardless of this setting. |
| Mithril batch size | `mithril.batchChunks` | `--mithril-batch-chunks` | `DINGO_MITHRIL_BATCH_CHUNKS` | For node-managed Mithril, set the value to at least `1`. |
| Immutable chunk window | `mithril.windowChunks` | `--mithril-window-chunks` | `DINGO_MITHRIL_WINDOW_CHUNKS` | `64` by default; `0` also selects `64`. Limits the number of immutable chunk files that Dingo keeps on disk while it reads certified files to restore imported output bytes during node-managed Mithril synchronization, when `dingo mithril sync` catches up, and during ledger-state re-import. |
| Concurrent immutable chunk downloads | `mithril.downloadWorkers` | `--mithril-download-workers` | `DINGO_MITHRIL_DOWNLOAD_WORKERS` | `16` by default. Sets the number of concurrent immutable chunk downloads for node-managed Mithril synchronization, when `dingo mithril sync` catches up, and during ledger-state re-import. The value must be at least `1`. |
| Mithril check interval | `mithril.checkInterval` | `--mithril-check-interval` | `DINGO_MITHRIL_CHECK_INTERVAL` | For node-managed Mithril, set a positive duration. |
| Mithril retry backoff | `mithril.retryBackoff` | `--mithril-retry-backoff` | `DINGO_MITHRIL_RETRY_BACKOFF` | For node-managed Mithril, set a positive duration. |
| Mithril artifact backend | `mithril.backend` | `--mithril-backend` | `DINGO_MITHRIL_BACKEND` | `v2` (empty also selects `v2`). Dingo rejects `v1` and v1 CLI paths. The v2 backend uses incremental Cardano database artifacts, requires verified ancillary ledger state and immutable digests during bootstrap, and treats the v2 artifact layout as authoritative. |
| Mithril pinned digest | `mithril.pinnedDigest` | `--mithril-pinned-digest` | `DINGO_MITHRIL_PINNED_DIGEST` | Empty by default. When configuration sets this value for a fresh bootstrap, the value must identify a v2 Cardano database artifact. Dingo rejects v1 snapshot pins and digests. |
| Cleanup after Mithril load | `mithril.cleanupAfterLoad` | `--mithril-cleanup-after-load` | `DINGO_MITHRIL_CLEANUP` | `true` by default. When enabled, Dingo retires extracted immutable chunks incrementally after committing their blocks. If a load stops before completion, Dingo reads the internal `mithril_immutable_retired_below` resume marker and starts the next run after the chunks it already retired. |

When configuration enables node-managed Mithril and supplies its catch-up factory,
Dingo validates `mithril.batchChunks`, `mithril.windowChunks`,
`mithril.downloadWorkers`, `mithril.checkInterval`, and
`mithril.retryBackoff` at startup. `mithril.windowChunks` must be at least
`mithril.batchChunks`. Dingo rejects startup when this node-managed Mithril
configuration enables history expiry together with IndexerDB/API storage.

### Mithril signer

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Enable Mithril signer | `mithril.signer.enabled` | `--mithril-signer-enabled` | `DINGO_MITHRIL_SIGNER_ENABLED` | `false` by default. When enabled, Dingo starts the signer service with `dingo serve`. One-shot commands do not start the service. |
| KES signing key | `mithril.signer.kesKey` | `--mithril-signer-kes-key` | `DINGO_MITHRIL_SIGNER_KES_KEY` | Required when the signer is enabled. Set a regular file outside `databasePath`. When block production is enabled, this path must match the `shelleyKesKey` path of one block-producer pool. |
| Operational certificate | `mithril.signer.operationalCert` | `--mithril-signer-operational-cert` | `DINGO_MITHRIL_SIGNER_OPERATIONAL_CERT` | Required when the signer is enabled. Set a regular file outside `databasePath`. When block production is enabled, this path must match the `shelleyOperationalCertificate` path of the same block-producer pool as `kesKey`. |
| Cold verification key | `mithril.signer.coldVkey` | `--mithril-signer-cold-vkey` | `DINGO_MITHRIL_SIGNER_COLD_VKEY` | Required when the signer is enabled. Set a regular file outside `databasePath`. The key must verify the operational certificate. |
| STM signing key | `mithril.signer.stmKey` | `--mithril-signer-stm-key` | `DINGO_MITHRIL_SIGNER_STM_KEY` | Required when the signer is enabled. Dingo creates the file on first start. Retain it for the signer's registration. Keep it outside `databasePath`, because database restore removes that directory. |
| Aggregator endpoint | `mithril.signer.aggregatorEndpoint` | `--mithril-signer-aggregator-endpoint` | `DINGO_MITHRIL_SIGNER_AGGREGATOR_ENDPOINT` | Empty by default. Dingo uses this endpoint first, then `mithril.aggregatorUrl`, then the network default. Use a reference Mithril aggregator endpoint. The URL cannot contain userinfo, a query, or a fragment. Use HTTPS unless `mithril.allowInsecureHttp` is enabled. |

### Mithril download limit

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Compressed size limit for each downloaded Mithril object | `mithril.downloadMaxBytes` | `--mithril-download-max-bytes` | `DINGO_MITHRIL_DOWNLOAD_MAX_BYTES` | `0` uses the built-in per-object compressed limits. A positive value replaces the limit for every downloaded object. Dingo rejects a negative value during startup or configuration validation. |

When `mithril.downloadMaxBytes` is `0`, Dingo uses these built-in compressed limits:

| Mithril object | Built-in limit |
| --- | --- |
| v2 immutable archive | `1 GiB` |
| v2 digest list | `256 MiB` |
| v2 ancillary data | `64 GiB` |

### Mithril artifact server

The `mithril.server` settings control `dingo mithril snapshot create` and
`dingo mithril serve`. Snapshot artifact reads are public. Aggregator signer
registration and registration closure accept anonymous requests. Set
`mithril.server.publicBaseUrl` to the public origin that appears in snapshot
download locations.

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Artifact server port | `mithril.server.port` | `--mithril-server-port` | `DINGO_MITHRIL_SERVER_PORT` | `8081`. `dingo mithril serve` listens on this port and the root `bindAddr`. |
| Public snapshot origin | `mithril.server.publicBaseUrl` | `--mithril-server-public-base-url` | `DINGO_MITHRIL_SERVER_PUBLIC_BASE_URL` | Dingo requires this setting for `dingo mithril serve`. Set an absolute HTTP or HTTPS origin without credentials, a path, a query, or a fragment. |
| Artifact store | `mithril.server.artifactStore` | `--mithril-server-artifact-store` | `DINGO_MITHRIL_SERVER_ARTIFACT_STORE` | Empty. Set a filesystem directory, `s3://bucket/prefix/`, or `gcs://bucket/prefix/`. A non-empty S3 or GCS object prefix must end with `/`; Dingo rejects a bare prefix. The latter two require a build with `dingo_extra_plugins`. |
| Redirect base URL | `mithril.server.redirectBaseUrl` | `--mithril-server-redirect-base-url` | `DINGO_MITHRIL_SERVER_REDIRECT_BASE_URL` | Empty. When set, archive requests redirect to this base URL plus the object key instead of streaming the object. Use it only when the remote objects are publicly readable. |
| Snapshot retention | `mithril.server.keepSnapshots` | `--mithril-server-keep-snapshots` | `DINGO_MITHRIL_SERVER_KEEP_SNAPSHOTS` | `0` keeps every produced snapshot. A positive value retains that many newest snapshots. |
| Ancillary signing key | `mithril.server.ancillarySigningKeyFile` | `--mithril-server-ancillary-signing-key-file` | `DINGO_MITHRIL_SERVER_ANCILLARY_SIGNING_KEY_FILE` | Empty. Set the Ed25519 Mithril JSON hex key that signs each ancillary manifest. |
| Artifact server TLS | `mithril.server.tlsEnabled` | `--mithril-server-tls-enabled` | `DINGO_MITHRIL_SERVER_TLS_ENABLED` | `false`. When enabled, the server uses the shared `tlsCertFilePath` and `tlsKeyFilePath`. |
| Aggregator endpoints | `mithril.server.aggregator.enabled` | `--mithril-aggregator-enabled` | `DINGO_MITHRIL_AGGREGATOR_ENABLED` | `false`. Enable signer registration, signature collection, and snapshot certification. |
| Signer registration epoch | `mithril.server.aggregator.epoch` | `--mithril-aggregator-epoch` | `DINGO_MITHRIL_AGGREGATOR_EPOCH` | `0` selects no usable epoch; set at least `1` when the aggregator is enabled. The genesis certificate uses the preceding epoch. |
| STM quorum | `mithril.server.aggregator.k` | `--mithril-aggregator-k` | `DINGO_MITHRIL_AGGREGATOR_K` | `0` until configured. Set a positive quorum that does not exceed `m`. |
| STM lottery size | `mithril.server.aggregator.m` | `--mithril-aggregator-m` | `DINGO_MITHRIL_AGGREGATOR_M` | `0` until configured. Set a positive value when the aggregator is enabled. |
| STM win probability | `mithril.server.aggregator.phiF` | `--mithril-aggregator-phi-f` | `DINGO_MITHRIL_AGGREGATOR_PHI_F` | `0` until configured. Set a value greater than `0` and no greater than `1`. |
| Aggregator genesis signing key | `mithril.server.aggregator.genesisSigningKeyFile` | `--mithril-aggregator-genesis-signing-key-file` | `DINGO_MITHRIL_AGGREGATOR_GENESIS_SIGNING_KEY_FILE` | Required when the aggregator is enabled. Set an Ed25519 Mithril JSON hex key. |
| Aggregator operator token | `mithril.server.aggregator.operatorTokenFile` | `--mithril-aggregator-operator-token-file` | `DINGO_MITHRIL_AGGREGATOR_OPERATOR_TOKEN_FILE` | Dingo accepts this legacy value for compatibility but ignores it; it has no effect. The aggregator does not require this setting. |

### SQLite metadata storage validation

When `plugins.storage.metadata.provider` is `sqlite`, or when the configuration
omits the provider and Dingo defaults it to `sqlite`, set a root `databasePath`
that is not empty. Dingo rejects startup when `databasePath` is empty in either
case.

The SQLite metadata provider uses `plugins.storage.metadata.config.writeCacheSizeMb`
to set the write cache size in MiB. An explicit value overrides the automatic
default. When configuration omits this setting, Dingo uses these defaults:

| Storage configuration | Default write cache |
| --- | --- |
| Core storage | `128 MiB` |
| Full API store | Host memory divided by `16`, clamped to `256–2048 MiB` |
| API `datum_index` partial profile | `256 MiB` |

On Linux, Dingo bases the full API default on the smaller of physical memory and
the applicable cgroup memory limit. When Dingo cannot determine host memory or
runs on a non-Linux platform, it uses the `256 MiB` minimum. Configure the value
through the generic plugin environment variable
`DINGO_PLUGINS_STORAGE_METADATA_CONFIG_WRITECACHESIZEMB` when an environment
override is required.

### SQL metadata TLS

Provider-generated PostgreSQL connections use `sslMode: verify-full` by
default, which verifies the server certificate and hostname. Provider-generated
MySQL connections use `tls=true` when `sslMode` is unset and the host is not a
loopback host; `localhost`, `127.0.0.1`, and `::1` remain exempt from this
automatic remote-TLS default. An explicitly supplied `dsn` remains authoritative
and bypasses these provider-generated defaults.

MySQL snapshot and restore reject `tls=skip-verify` instead of weakening the
connection to opportunistic TLS. Use an explicit supported mode such as
`tls=false`, `tls=true`, or `tls=preferred` when the lifecycle operation needs a
different setting.

### Midnight auth-token configuration

Configure the Midnight auth-token fields under `midnight` when registration
authorization must use a specific policy and asset.

| Setting | YAML key | Default | Validation and behavior |
| --- | --- | --- | --- |
| Auth-token policy ID | `midnight.authTokenPolicyId` | Empty | The configured policy ID must contain exactly 56 hexadecimal characters and decode to 28 bytes. |
| Auth-token asset name | `midnight.authTokenAssetName` | Empty | Dingo uses this value with the configured policy ID when it validates an auth token. |

Operators must set both fields or leave both fields empty. A partial pair fails
configuration and startup validation. When configured, Dingo accepts an auth
token only when its policy ID and asset name exactly match the configured
values.

### Badger value-log garbage collection

Configure these provider YAML keys under `plugins.storage.blob.config` for the
Badger provider. These settings do not add top-level CLI flags or environment
variables.

Dingo uses `1 MiB` as the default for
`plugins.storage.blob.config.valueThreshold`, except during Core-mode `sync`
and Mithril sync, when Dingo uses `1 KiB`.
An explicit YAML value overrides either mode default, including an explicit
`0`.

| Setting | Provider YAML key | Default | Validation and behavior |
| --- | --- | --- | --- |
| Block cache size | `plugins.storage.blob.config.blockCacheSize` | `0` in Core mode; `256 MiB` in API mode | For a non-empty on-disk Badger data directory, Dingo rejects the configuration and returns an error when compression is enabled and `blockCacheSize` is `0`; set a positive `blockCacheSize` for compression. |
| Index cache size | `plugins.storage.blob.config.indexCacheSize` | `0` in Core mode and API mode | Set a byte count for the index cache. |
| Compression | `plugins.storage.blob.config.compression` | `false` in Core mode; enabled in API mode | Dingo accepts a zero `blockCacheSize` when compression is disabled. |
| Memtable size | `plugins.storage.blob.config.memTableSize` | `512 MiB` only when storage mode is `core` and run mode is `sync`; all other storage and run mode combinations use `128 MiB` when configuration omits this setting or sets it to `0` | Set a byte count. An explicit value overrides the built-in default. No top-level CLI flag or environment variable exists. |
| Value-log GC interval | `plugins.storage.blob.config.gcInterval` | `5m` | A zero interval selects the `5m` default. Dingo rejects negative intervals. |
| Value-log GC discard ratio | `plugins.storage.blob.config.gcDiscardRatio` | `0.5` | The value must be strictly greater than `0` and less than `1`. |

Dingo keeps value-log GC disabled in both `load` and `sync` bulk-import modes,
even when the Badger provider configuration sets
`plugins.storage.blob.config.gc` to `true`.

### Database lifecycle snapshot pause bound

| Setting | YAML key | CLI flag | Environment variable | Default | Validation and scope |
| --- | --- | --- | --- | --- | --- |
| Snapshot commit pause bound | `databaseLifecycle.snapshotMaxCommitPause` | `--db-snapshot-max-commit-pause` | `DINGO_DB_LIFECYCLE_SNAPSHOT_MAX_COMMIT_PAUSE` | `30s`. Set `0s` for no bound. | Set a nonnegative duration. Dingo rejects negative values during configuration validation. A positive duration limits manual and offline, live, and automatic epoch-boundary snapshots after they acquire the commit barrier. If the bound is exceeded, Dingo cancels the snapshot, removes partial output, and reports an error that wraps `ErrCommitPauseExceeded`. |

### Database lifecycle snapshot directory

| Setting | YAML key | CLI flag | Environment variable | Default and validation |
| --- | --- | --- | --- | --- |
| Local snapshot directory | `databaseLifecycle.snapshotDir` | `--db-snapshot-dir` | — | Empty by default. Set the local directory for automatic and Bark-triggered snapshots. Dingo requires it when `snapshotEnabled` is true and when Bark mounts its DatabaseService. On Unix, Dingo requires the directory to belong to the process user or root and to be writable. Any ancestor writable by the group or others must have the sticky bit; setgid alone, including a Kubernetes `fsGroup` volume root, does not stop other group members from renaming entries. On Windows, Dingo requires the current user or the Administrators group to own the directory and requires it to be writable. |

Dingo keeps configured snapshot roots and generated local snapshot and staging
paths private. Unix directories use `0700` permissions and files use `0600`.
Windows uses protected owner-only ACLs. Dingo rejects a snapshot directory that
does not satisfy the ownership or writability requirements.

### Database lifecycle snapshot cloud destinations

| Setting | YAML key | Validation and scope |
| --- | --- | --- |
| Snapshot cloud destination | `databaseLifecycle.snapshotCloudDestination` | Dingo compares this setting with the corresponding setting for each other chain. |
| Snapshot cloud destination prefix | `databaseLifecycle.snapshotCloudDestinationPrefix` | Dingo uses this setting when checking destinations across chains. A non-empty S3 or GCS object prefix must end with `/`; Dingo rejects a bare prefix. |

In a multi-chain deployment, Dingo rejects equal or nested cloud snapshot
destinations across chains when they target the same bucket and one object
prefix equals or contains the other on a path-segment boundary. Prefixes that
merely share leading text without a path-segment boundary do not overlap.

Before or during migration, rename existing objects that operators wrote under a
bare prefix, such as `foo<hex-key>`, to the slash-terminated form `foo/<hex-key>`.

### Database lifecycle snapshot trust key

| Setting | YAML key | CLI flag | Environment variable | Default and validation |
| --- | --- | --- | --- | --- |
| Snapshot trust-key file | `databaseLifecycle.snapshotTrustKeyFile` | `--db-snapshot-trust-key-file` | `DINGO_DB_LIFECYCLE_SNAPSHOT_TRUST_KEY_FILE` | Empty by default. A configured file must contain at least 16 bytes and no more than 1024 bytes, and must be a regular, non-symlink file. |

Unix requires the file to belong to the current user and to grant no group or
other access. Windows accepts the current user or `BUILTIN\Administrators` as
owner when the process belongs to that group. Its DACL may contain only the
owner, `Administrators`, `SYSTEM`, `Creator Owner`, and `Owner Rights`, plus
the restricted local `Administrator` ACE when `Administrators` owns the file.
Dingo rejects an invalid file during snapshot authentication and during any
lifecycle operation that needs the trust key.
Operators must provide an acceptable trust key to enable cloud snapshot
mirroring. Dingo rejects unsigned legacy snapshots instead of automatically
signing them for mirroring.

On Unix, unkeyed local restores require a private snapshot location that the
restoring process trusts. Dingo applies the same ancestor ownership and
sticky-bit checks to that path. On Windows, they require an authenticated manifest.
See the bootstrap and data maintenance guide for the required operational
checks.

### Bark remote lifecycle service

The remote Bark lifecycle service is disabled by default. When enabled, it
provides `Stop`, `Restart`, and `GetStatus` operations through Bark. Bark uses
`127.0.0.1` by default when a lifecycle service is mounted; set `barkHost` to
expose it on another interface.

| Setting | YAML key | CLI flag | Environment variable | Default and requirements |
| --- | --- | --- | --- | --- |
| Enable lifecycle service | `barkLifecycleEnabled` | `--bark-lifecycle-enabled` | `DINGO_BARK_LIFECYCLE_ENABLED` | `false`. Enabling it requires a nonzero `barkPort`. TLS certificate and key files are optional unless `barkLifecycleOperatorCertificateFingerprints` or `barkLifecycleOperatorClientCommonNames` is nonempty. |
| Bark client CA bundle | `barkClientCaFilePath` | `--bark-client-ca-file-path` | `DINGO_BARK_CLIENT_CA_FILE_PATH` | Empty by default. Set a PEM bundle containing one or more parseable `CERTIFICATE` blocks. A nonempty fingerprint or common-name list for a mounted DatabaseService or LifecycleService also requires this setting and an effective Bark TLS certificate and key pair; the CA verifies certificates but does not authorize them. |
| Bark TLS certificate file path | `barkTlsCertFilePath` | `--bark-tls-cert-file-path` | `DINGO_BARK_TLS_CERT_FILE_PATH` | Empty by default. Set with `barkTlsKeyFilePath` to give Bark its own server certificate pair. The dedicated pair overrides `tlsCertFilePath` and `tlsKeyFilePath` for Bark. |
| Bark TLS private key file path | `barkTlsKeyFilePath` | `--bark-tls-key-file-path` | `DINGO_BARK_TLS_KEY_FILE_PATH` | Empty by default. Set with `barkTlsCertFilePath` to give Bark its own server certificate pair. |
| Database operator certificates | `barkOperatorCertificateFingerprints` | `--bark-operator-certificate-fingerprints` | `DINGO_BARK_OPERATOR_CERTIFICATE_FINGERPRINTS` | Empty by default, so a mounted DatabaseService accepts anonymous callers. A nonempty list pins the client certificates allowed to call DatabaseService and requires the effective Bark TLS certificate, key, and client CA settings. Values must be SHA-256 fingerprints of client certificate DER bytes. |
| Lifecycle operator certificates | `barkLifecycleOperatorCertificateFingerprints` | `--bark-lifecycle-operator-certificate-fingerprints` | `DINGO_BARK_LIFECYCLE_OPERATOR_CERTIFICATE_FINGERPRINTS` | Empty by default, so a mounted LifecycleService accepts anonymous callers. A nonempty list pins the client certificates allowed to call LifecycleService and requires the effective Bark TLS certificate, key, and client CA settings. Values must be SHA-256 fingerprints of client certificate DER bytes. |
| Database operator common names | `barkOperatorClientCommonNames` | `--bark-operator-client-common-names` | `DINGO_BARK_OPERATOR_CLIENT_COMMON_NAMES` | Empty by default. A listed common name authorizes a CA-verified client certificate only when its subject contains that common name alone and its extended key usage explicitly includes client authentication. |
| Lifecycle operator common names | `barkLifecycleOperatorClientCommonNames` | `--bark-lifecycle-operator-client-common-names` | `DINGO_BARK_LIFECYCLE_OPERATOR_CLIENT_COMMON_NAMES` | Empty by default. A listed common name authorizes a CA-verified client certificate only when its subject contains that common name alone and its extended key usage explicitly includes client authentication. |
| Event publish operator certificates | `barkEventPublishOperatorCertificateFingerprints` | `--bark-event-publish-operator-certificate-fingerprints` | `DINGO_BARK_EVENT_PUBLISH_OPERATOR_CERTIFICATE_FINGERPRINTS` | Empty by default. A nonempty list restricts `EventService.Publish` and `EventService.PublishBatch` to the listed client certificate fingerprints; subscriptions and schema calls remain anonymous. |
| Event publish operator common names | `barkEventPublishOperatorClientCommonNames` | `--bark-event-publish-operator-client-common-names` | `DINGO_BARK_EVENT_PUBLISH_OPERATOR_CLIENT_COMMON_NAMES` | Empty by default. A nonempty list restricts `EventService.Publish` and `EventService.PublishBatch` to CA-verified client certificates with the listed CN-only subjects and explicit client-auth EKU; subscriptions and schema calls remain anonymous. |
| TLS certificate file path | `tlsCertFilePath` | `--tls-cert-file-path` | `TLS_CERT_FILE_PATH` | Empty by default. Shared Bark server certificate path when dedicated Bark TLS paths are unset. Bark enables TLS when this setting and `tlsKeyFilePath` are both set. |
| TLS private key file path | `tlsKeyFilePath` | `--tls-key-file-path` | `TLS_KEY_FILE_PATH` | Empty by default. Shared Bark server private key path paired with `tlsCertFilePath` when dedicated Bark TLS paths are unset. |
| Private or special-use addresses for block downloads | `barkBlockDownloadAllowPrivateAddresses` | `--bark-block-download-allow-private-addresses` | `DINGO_BARK_BLOCK_DOWNLOAD_ALLOW_PRIVATE_ADDRESSES` | `false`. When `true`, Dingo permits private or special-use resolved addresses for Bark block-download destinations. Dingo still checks the origin allowlist, requires HTTPS, validates redirects, and disables proxy use. This setting affects block downloads only, not Bark RPC traffic. |

Each nonempty fingerprint or common-name list opts its mounted service into
client-certificate authorization independently. With no fingerprint or
common-name list, mounted `DatabaseService` and `LifecycleService` accept
anonymous callers. `ArchiveService` remains anonymous, and `EventService`
subscriptions and schema calls remain anonymous. `EventService.Publish` and
`EventService.PublishBatch` remain anonymous when both event publish lists are
empty; either list restricts those procedures to the listed client identities.
When an authorization list is nonempty for its service, Bark requires an
effective TLS certificate and key pair and `barkClientCaFilePath` before
startup. Dedicated Bark TLS paths override the shared pair for Bark. The CA
bundle must contain at least one parseable PEM `CERTIFICATE` block; empty,
malformed, or non-certificate bundles fail startup. The CA verifies a presented
 certificate but does not authorize it. Common-name authorization additionally
 requires a CA-verified leaf whose subject has one non-empty common name and no
 other subject attributes, and whose extended key usage explicitly includes
 client authentication.
Fingerprint values use the SHA-256 digest of the client certificate DER bytes;
hexadecimal values accept either letter case and optional colons, while
malformed or incorrectly sized values fail validation. Bark reloads server
keypairs and client CA bundles for new TLS handshakes without a restart. A
failed or partial PEM reload keeps the last-good material in use. Bark rejects a
call without a client certificate as `Unauthenticated` and rejects a verified
certificate that the corresponding list does not contain as `PermissionDenied`.
DatabaseService credentials remain separate and do not grant LifecycleService
access. `Restart` is available on Unix platforms; other platforms return an
unsupported operation error.

### Bark archive lookup budgets

| Setting | YAML key | CLI flag | Environment variable | Default and validation |
| --- | --- | --- | --- | --- |
| Global archive lookups per second | `barkArchiveLookupsPerSecond` | `--bark-archive-lookups-per-second` | `DINGO_BARK_ARCHIVE_LOOKUPS_PER_SECOND` | `0` or unset by default, which is unlimited. Set a positive value to limit all anonymous `ArchiveService` callers. Dingo rejects negative values. |
| Per-caller archive lookups per second | `barkArchiveCallerLookupsPerSecond` | `--bark-archive-caller-lookups-per-second` | `DINGO_BARK_ARCHIVE_CALLER_LOOKUPS_PER_SECOND` | `0` or unset by default, which is unlimited. Set a positive value to limit one caller address or IPv6 `/64`. Dingo rejects negative values. |

Dingo charges one base lookup to both budgets for each `FetchBlock` reference.
For a batch containing height references, Dingo also reserves `66` lookup units
once to resolve the highest indexed block and reserves additional lookup units
for each height reference based on binary-search probes up to that bound. Dingo
reserves the budget for each stale-tail retry during bound resolution and each
stale interior index skip during a height search before performing that work.
The base and additional charges apply to both the global and per-caller
budgets. If either budget cannot cover the required charge, Dingo refuses the
request with `RESOURCE_EXHAUSTED` before the corresponding archive or cloud
lookup. Large batches containing height references may need to be split.

### File-backed secret and parity inputs

File-backed inputs provide alternatives to literal values. Dingo applies the
same CLI, environment, YAML, and built-in default precedence described above.
Dingo rejects a source that sets both the literal form and the file form.

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Dingo Koios parity API key | `koiosParity.apiKey` | Removed; invalid: `--koios-parity-api-key` | `DINGO_KOIOS_PARITY_API_KEY` | Empty by default. YAML and this environment variable continue to accept literal API keys. |
| Dingo Koios parity API key file | `koiosParity.apiKeyFile` | `--koios-parity-api-key-file` | `DINGO_KOIOS_PARITY_API_KEY_FILE` | Empty by default. CLI input uses this file-backed option. Dingo reads the file as the API key string. |
| Koios parity strict mode | `koiosParity.strict` | `--koios-parity-strict` | `DINGO_KOIOS_PARITY_STRICT` | The release example sets this to `true`. When enabled, daily-tier quota exhaustion (`HTTP 429`, `Exceeded Tier Limit`) does not stop Dingo. Dingo records an `ERROR` state and retries on the `ERROR` schedule until Koios resets the daily quota, including quota errors from the sampled `/tx_info` path. Dingo does not turn these quota errors into `dingo_db_missing` results. If Dingo cannot persist the `ERROR` state, the failure remains fatal. |
| Generic plugin configuration field file | — | — | `DINGO_PLUGINS_<CAPABILITY>_CONFIG_<FIELD>_FILE` | Use instead of `DINGO_PLUGINS_<CAPABILITY>_CONFIG_<FIELD>`. Dingo reads the file as a plain string and does not parse its contents as YAML. |
| `koios-parity` API key file | — | `--api-key-file` | `KOIOS_API_KEY_FILE` | Use instead of `--api-key` or `KOIOS_API_KEY`. CLI flags take precedence over environment variables. |
| `koios-parity` metadata DSN file | — | `--metadata-dsn-file` | — | Use instead of `--metadata-dsn`. The file supplies the connection string as plain text. |
| `node-parity from-genesis` Koios API key file | — | `--koios-api-key-file` | — | Use instead of `--koios-api-key`. The file supplies the API key used for the Koios request. |
| `node-parity from-genesis` boundary capture directory | — | `--boundary-capture-dir` | — | Optional directory where the `from-genesis` UTxO comparison flow stores boundary captures when UTxO comparison is enabled. |
| `node-parity from-genesis` transaction info batch size | — | `--koios-tx-info-batch-size` | — | `40` by default. Controls the number of transaction hashes in each `/tx_info` request. The valid range is `1` through `999`. The public host rejects request bodies over `5120` bytes, so use a larger value only with a host that accepts larger requests. |
| `node-parity from-genesis` transaction info concurrency | — | `--koios-tx-info-concurrency` | — | `8` by default. Controls the number of `/tx_info` requests kept in flight. The valid range is `1` through `64`. |

Every file-backed value must meet these requirements:

- The path must identify a regular file. Dingo rejects directories, devices,
  and other non-regular paths.
- On Unix, Dingo requires the file and every ancestor path entry to belong to
  the Dingo process user or root. Any ancestor writable by the group or others
  must have the sticky bit. Setgid alone, including a Kubernetes `fsGroup`
  volume root, does not stop other group members from renaming entries. Add the
  sticky bit with `chmod +t` or remove group and other write access.
- Dingo accepts at most `64 KiB` of file content. Dingo strips trailing `CR`
  and `LF` characters, then rejects empty or whitespace-only content.
- File permissions or ACLs must satisfy the platform security policy. Unix
  files can allow owner and group access but cannot allow access to other
  users. Windows ACLs can allow only the owner, Administrators, and SYSTEM.
- Dingo identifies the value or path in errors but never includes file contents.

### Token registry source and manifest authentication

When token registry sync is enabled, Dingo uses the public registry archive for
the configured network when `manifestUrl` is empty. A signed operator mirror
requires `manifestUrl` and `trustedManifestKey` together; setting only one makes
the configuration invalid.

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Signed manifest URL | `tokenRegistry.manifestUrl` | `--token-registry-manifest-url` | `DINGO_TOKEN_REGISTRY_MANIFEST_URL` | Empty by default. Leave empty for public archive sync. Set an absolute HTTPS URL only with `trustedManifestKey` for a signed mirror. |
| Trusted manifest key | `tokenRegistry.trustedManifestKey` | `--token-registry-trusted-manifest-key` | `DINGO_TOKEN_REGISTRY_TRUSTED_MANIFEST_KEY` | Empty by default. Leave empty for public archive sync. Set a hex-encoded 32-byte Ed25519 public key only with `manifestUrl` for a signed mirror. |
| Allow manifest rollback | `tokenRegistry.allowRollback` | `--token-registry-allow-rollback` | `DINGO_TOKEN_REGISTRY_ALLOW_ROLLBACK` | `false` by default. For signed manifest mirrors, set `true` only for an intentional publisher rollback. |

If `tokenRegistry.sourceUrl` has an explicit value, Dingo requires an absolute
HTTPS URL and uses it as the archive source instead of the network default.

When both signed mirror fields are set, Dingo verifies the signed manifest
against the configured archive URL, exact compressed size, and BLAKE2b-256
digest. The manifest also supplies the sequence used for rollback checks. Dingo
rejects unauthenticated, mismatched, or incomplete signed-manifest snapshots.
Dingo also rejects a lower sequence unless `allowRollback` is `true`, and
rejects a same-sequence digest change. A rejected signed-manifest snapshot does
not replace the last accepted snapshot.

### Token registry header credentials

Use `tokenRegistry.headerSecrets` for credentials required by an authenticated
token registry mirror. The YAML form is a map of header names to secret values:

```yaml
tokenRegistry:
  headerSecrets:
    Authorization: "Bearer <token>"
```

The environment form is
`DINGO_TOKEN_REGISTRY_HEADER_SECRETS`, using `name:value` pairs separated by
commas. Dingo splits each pair at the first colon, so a value can contain
additional colons but cannot contain a comma. No CLI flag exists because a
command line would expose these credentials in the process list.

Dingo redacts header values from rendered configuration and errors. A request
with header credentials must use an HTTPS source URL or a loopback source.
Dingo rejects malformed header names and values as well as reserved header
names used by the transport or request. When a redirect changes the scheme or
host, Dingo removes the configured credentials before following it.

### Block production

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Leios endorser-block reference cap | `forgeEbMaxTxRefs` | `--forge-eb-max-tx-refs` | `DINGO_FORGE_EB_MAX_TX_REFS` | The v0.102.0 default is `0`, which disables only the operator reference-count cap. Protocol and encoded-size bounds still limit reference selection. Set a positive value to impose a lower operator cap. |

Dingo v0.94.0 does not support `ForgePrimaryChainTipToleranceSlots` or
`forgePrimaryChainTipToleranceSlots` in YAML, the CLI, or environment
variables.
Remove these settings rather than replacing them with another field.

Set the optional `forgeAppliedTipStalenessSlots` setting in YAML, with the
`--forge-applied-tip-staleness-slots` CLI flag, or with the
`DINGO_FORGE_APPLIED_TIP_STALENESS_SLOTS` environment variable. Its default is
`0`, which disables the bound. Dingo evaluates the bound only when a
corroborated upstream target exists and ignores it when the target is unknown.

#### Multiple block producer pools

| Setting | YAML key | CLI flag | Environment variable | Default and behavior |
| --- | --- | --- | --- | --- |
| Multiple block producer pools | `blockProducerPools` | — | — | Absent or empty by default. Dingo then uses the existing top level single pool `shelley*` key and KES settings. A populated list replaces those top level settings and configures each pool from its list entry. The list and its nested values are YAML only; no separate CLI flags or environment variables apply to list entries. |

Each `blockProducerPools` entry requires `shelleyVrfKey`,
`shelleyOperationalCertificate`, and exactly one KES source:
`shelleyKesKey`, `shelleyKesAgentSocket`, or a remote
`shelleyKesAgentAddress` or `shelleyKesAgentAddresses`. The top level
`shelleyKesAgentSignTimeout` and `shelleyKeyWatchInterval` settings apply to
all pools. Dingo rejects a populated list that also sets legacy top level
single pool `shelley*` key or KES settings, and rejects duplicate operational
certificate paths.

Pools may share a remote KES listener address only when each pool names a
different `shelleyKesAgentProfile`. A missing or duplicated profile makes the
configuration invalid. The single address and ordered address list remain
available as `shelleyKesAgentAddress` and `shelleyKesAgentAddresses`.

#### Shelley KES agent socket

The `--shelley-kes-agent-socket` flag supports filesystem socket paths and
Linux abstract socket addresses. Dingo resolves a relative filesystem path
once at client construction and reuses the resolved path across reconnects. It
preserves `@`-prefixed abstract addresses, rejects literal NUL-prefixed
addresses at client construction, and enforces platform socket-length limits.

#### Remote Shelley KES agents

The CLI flags and environment variables below configure the top-level remote
KES settings. Each `blockProducerPools` entry accepts the YAML keys, except
`shelleyKesAgentSignTimeout`, which is top-level only and applies to every
pool. The CLI and environment bindings apply only to the top-level pool.

The link to a remote agent is TLS 1.3 by default. Dingo authenticates the agent
by the server key pin when one is set, and otherwise by standard x509
verification. Each setting in this table except the addresses applies to every
address in `shelleyKesAgentAddresses`. The pin, CA bundle, client certificate,
client key, plain-TCP switch, and profile all require `shelleyKesAgentAddress`
or `shelleyKesAgentAddresses`; Dingo rejects any of them without an address.

| Setting | YAML key | CLI flag | Environment variable | Default and validation |
| --- | --- | --- | --- | --- |
| Single remote KES agent address | `shelleyKesAgentAddress` or `blockProducerPools[].shelleyKesAgentAddress` | `--shelley-kes-agent-address` | `SHELLEY_KES_AGENT_ADDRESS` | Empty. Use a `host:port` address for a remote signing listener; the setting selects sign mode. Use either this field or `shelleyKesAgentAddresses`, not both. |
| Ordered remote KES agent addresses | `shelleyKesAgentAddresses` or `blockProducerPools[].shelleyKesAgentAddresses` | `--shelley-kes-agent-addresses` | `SHELLEY_KES_AGENT_ADDRESSES` | Empty. Enter an ordered list of `host:port` addresses. Dingo uses the list order for remote signing and validates every address. |
| Remote KES agent profile | `shelleyKesAgentProfile` or `blockProducerPools[].shelleyKesAgentProfile` | `--shelley-kes-agent-profile` | `SHELLEY_KES_AGENT_PROFILE` | Empty. A profile requires a remote agent address. Shared remote listener addresses require a distinct profile for each pool; missing or duplicate profiles are invalid. |
| Remote KES agent server key pin | `shelleyKesAgentServerSpkiSha256` or `blockProducerPools[].shelleyKesAgentServerSpkiSha256` | `--shelley-kes-agent-server-spki-sha256` | `SHELLEY_KES_AGENT_SERVER_SPKI_SHA256` | Empty. Enter the hex SHA-256 of the agent's TLS certificate SubjectPublicKeyInfo, which the agent logs at startup as `server_spki_sha256`. Dingo trims surrounding whitespace and requires exactly 64 hex characters. When set without a CA bundle, Dingo authenticates the agent by this pin instead of a certificate authority. When empty, Dingo verifies the agent's certificate with standard x509 against the system roots for the address's host name; on Unix, `SSL_CERT_FILE` and `SSL_CERT_DIR` select a private CA. When both this pin and `shelleyKesAgentCaFile` are set, both checks must pass. Cannot be combined with `shelleyKesAgentPlaintext`. |
| Remote KES agent server CA bundle | `shelleyKesAgentCaFile` or `blockProducerPools[].shelleyKesAgentCaFile` | `--shelley-kes-agent-ca-file` | `SHELLEY_KES_AGENT_CA_FILE` | Empty. Set a private CA bundle for verifying the remote agent's server certificate in place of the system roots. Dingo reloads the CA bundle for new sessions without a restart. When `shelleyKesAgentServerSpkiSha256` is also set, both the CA verification and SPKI pin must pass. Cannot be combined with `shelleyKesAgentPlaintext`. |
| Remote KES agent client certificate | `shelleyKesAgentClientCertFile` or `blockProducerPools[].shelleyKesAgentClientCertFile` | `--shelley-kes-agent-client-cert-file` | `SHELLEY_KES_AGENT_CLIENT_CERT_FILE` | Empty. Path to this node's PEM TLS client certificate for the remote agent. Optional; set it together with `shelleyKesAgentClientKeyFile` or leave both empty. With both set, Dingo presents the certificate when the agent requests one, and the link uses mutual TLS only in that case; the agent decides whether to request it, and Bursa requests one only when `kes_agent.attested_client_ca_file` is set. Without them, Dingo sends no client certificate. Cannot be combined with `shelleyKesAgentPlaintext`. |
| Remote KES agent client key | `shelleyKesAgentClientKeyFile` or `blockProducerPools[].shelleyKesAgentClientKeyFile` | `--shelley-kes-agent-client-key-file` | `SHELLEY_KES_AGENT_CLIENT_KEY_FILE` | Empty. Path to this node's PEM TLS client key for the remote agent. Dingo rejects a client key without a client certificate, and a certificate without a key. |
| Remote KES agent plain TCP | `shelleyKesAgentPlaintext` or `blockProducerPools[].shelleyKesAgentPlaintext` | `--shelley-kes-agent-plaintext` | `SHELLEY_KES_AGENT_PLAINTEXT` | `false`. Set `true` to run the remote agent link over plain TCP instead of TLS, for deployments where something else secures the link, such as a service mesh sidecar. The agent's counterpart setting is `kes_agent.attested_plaintext`. A server key pin, CA bundle, and client certificate need TLS, so Dingo rejects this setting together with `shelleyKesAgentServerSpkiSha256`, `shelleyKesAgentCaFile`, `shelleyKesAgentClientCertFile`, or `shelleyKesAgentClientKeyFile`. |
| KES agent sign timeout | `shelleyKesAgentSignTimeout` | `--shelley-kes-agent-sign-timeout` | `SHELLEY_KES_AGENT_SIGN_TIMEOUT` | `0`, which uses the client default of `500ms`. Bounds one sign-mode round trip to the KES agent. Set a positive duration less than `1s`; Dingo rejects a negative value or a value of `1s` or more during configuration validation. Block production calls the signer synchronously on the slot-aligned loop, so the timeout must stay below one slot. Top-level only; it applies to every pool. |

### Kupo provider

The optional Kupo provider belongs under `plugins.api.kupo`. Set
`provider: "builtin"` to use the built-in provider. Kupo requires
`storageMode: api`; the `--kupo-provider` flag selects the provider from the
CLI. Set `plugins.api.kupo.config.port` to `0` to disable the Kupo listener.

The example also contains commented deployment patterns for relay, API/data,
block producer, archive, history-expiry, and development nodes. Review the
warnings in each pattern before enabling settings that alter consensus,
forging, or network exposure.


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
