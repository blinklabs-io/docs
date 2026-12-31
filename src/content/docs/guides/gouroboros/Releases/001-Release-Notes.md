---
title: Latest Releases
description: gOuroboros Release Notes
---

## Keep your gOuroboros releases current to ensure you're always running the latest performance boosts💪, new features✨, and critical fixes🔧. 

<br>

☑️ Select a version below to view the full release notes.

- Version: v0.234.3 - *[View Release Notes](../v0-234-3)*
  * Improved Dijkstra transaction decoding and type detection, reduced native script allocation growth, and streamlined formatted connection address handling.
- Version: v0.234.2 - *[View Release Notes](../v0-234-2)*
  * Aligned pre-Conway protocol-parameter encoding with the reference node, strengthened Plutus V4 validation for overlapping inputs, and streamlined shared CBOR encoding paths while preserving compatibility with legacy parameter encodings.
- Version: v0.234.1 - *[View Release Notes](../v0-234-1)*
  * Reduced Dijkstra block decoding allocations by staging transactions as pointers and sizing the returned value slice from the decoded count. A 1,000-transaction benchmark measures the improvement.
  * Improved `DijkstraTransaction.Consumed()` by returning the top-level input slice directly for valid transactions without subtransactions, returning `nil` for empty input sets, and retaining concatenation and ordering when subtransactions are present. Benchmarks and allocation regression tests target reductions in allocation count and bytes for multi-input transactions.
  * Expanded `CCVotingRestrictionError` by retaining `VoterId` and adding `Voter` with `common.Voter` data for the credential type and hash. Validation now populates this information for nil action IDs and prohibited committee votes, allowing callers to reconstruct `DisallowedVoters` encoding.
  * Optimized `DijkstraTransaction.Produced()` by iterating top-level and subtransaction outputs directly, skipping nil outputs, preserving consecutive `OutputIndex` values for each output list, and avoiding an intermediate filtered list. Benchmarks plus allocation and semantic regression tests cover the new behavior.
- Version: v0.234.0 - *[View Release Notes](../v0-234-0)*
  * Improved Dijkstra transaction decoding by reusing decoded body fields, reducing rescans and allocations while preserving rejection of unsupported 32-bit keys.
  * Reduced block limit validation overhead without temporary witness collections; singleton Conway redeemer iteration stops after its first yield even if a callback changes the map.
  * Changed ledger nil handling to normalize typed-nil state values and use direct rule checks and `IsNilGovAction`; direct callers and typed-nil wrappers may see a different rejection result or a panic.
  * Added `UtxorpcV1` and `UtxorpcV1Beta` conversion interfaces and builders while retaining deprecated v1alpha compatibility and returning `ErrScriptNotRepresentable` for require-guard native scripts in V1 beta.
  * Rejected indefinite-length CBOR byte strings in affected Dijkstra fields while continuing to accept arrays, maps, and byte strings in Plutus data and metadata.
- Version: v0.233.2 - *[View Release Notes](../v0-233-2)*
  * Reduced ledger block decoding allocation overhead by traversing existing encoded data directly, improving processing efficiency while preserving decoded results and validation behavior.
  * Preserved typed data decoding, required field and count checks, structural skipping, nesting limit handling, and first error ordering, with regression coverage for array nesting limits and invalid transaction bodies.
- Version: v0.233.1 - *[View Release Notes](../v0-233-1)*
  * Improved protocol shutdown handling: stopped senders now return delivery errors to queued operations, and each protocol role replaces its sender one at a time. Messages already in progress across multiple segments continue after a role stops through `Segment.SetContinuation` and `SetMoreFollows`. `RegisterProtocolWithSenderDone` lets callers observe sender completion, and read loops unregister receivers after empty messages.
  * Restored Conway transaction compilation by using decoded receiver fields for reference-script language checks without changing validation behavior.
  * Added per-connection handshake version maps for versions and encodings and validated custom maps during connection creation. Query mode now requires actual query replies, and `PerasVotes` uses only negotiated versions 17 and later.
  * Optimized ledger transaction encoding by removing reflection-built shadow types and temporary Conway bodies, and added `EncodeTransactionBodyFromFieldMap` for direct field-map encoding. The decoder processes Conway bodies directly, preserves the receiver when decoding returns an error, and keeps CBOR output unchanged.
  * Replaced protocol polling waits with signaling and added context-bounded blockfetch `GetBlockContext` and `GetBlockRangeContext` and chainsync `ReintersectContext` APIs that honor caller cancellation. Busy gates stop when the caller context is canceled, and blockfetch hash buffers no longer share mutable storage unexpectedly.
- Version: v0.232.0 - *[View Release Notes](../v0-232-0)*
  * Added `ledger/utxorpcv1` conversions from Conway and Dijkstra ledger data to utxorpc.v1 Cardano types.
  * Reduced allocations for each Tachys leader selection, lowering garbage collection pressure while preserving interval boundary behavior.
  * Corrected node to node version 16 handshakes so default proposals use four fields and keep Peras disabled. Version 16 peers can still send four or five fields, and Peras advertisement starts with version 17.
- Version: v0.231.0 - *[View Release Notes](../v0-231-0)*
  * Strengthened Leios request handling: the package exports `protocol.SendQueueSize` as `80`, caps outstanding `LeiosVotes` `Sync` requests at that capacity, refills `LeiosNotify` requests without waiting for reply consumption, and makes `Stop` non-blocking for reply delivery while discarding replies after shutdown begins.
  * Tightened Conway decoding compatibility: the decoder rejects misplaced CBOR tags, including tag `55799` and tags `2` and `3` bignums where it expects unsigned integers; rejects Plutus V4 reference scripts in Conway outputs and collateral returns; rejects reward key and reward script addresses as transaction outputs; wraps these refusals in `common.ErrDecodeNotAccepted`; and keeps BlockFetch raw fallback from bypassing refusals it can represent.
  * Stabilized protocol test reliability by waiting for signals instead of fixed time windows, reducing CI flakiness.
  * Updated the golangci-lint GitHub Action from `v9.3.0` to `v10.0.0`.
- Version: v0.230.1 - *[View Release Notes](../v0-230-1)*
  * Added the public `NewDijkstraBlockTransactionFromCbor` API for decoding a single Dijkstra block transaction from CBOR while rejecting any trailing data.
  * Improved Conway and Dijkstra CBOR validation by rejecting duplicate set members, withdrawals, certificates, pool owners, proposal procedures, sub-transaction IDs, guard credentials, and key hashes, while safely handling typed-nil certificates.
  * Replaced reflection based typed-nil checks in supported ledger headers and governance actions with concrete type switches, retained a fallback for foreign governance action types, and classified unsupported typed-nil headers appropriately.
  * Optimized performance through CBOR parsing refactoring that builds typed native-script trees, retains CBOR references, bounds child preallocation, and reduces decode allocations and latency.
- Version: v0.230.0 - *[View Release Notes](../v0-230-0)*
- Version: v0.229.0 - *[View Release Notes](../v0-229-0)*
- Version: v0.228.0 - *[View Release Notes](../v0-228-0)*
- Version: v0.227.3 - *[View Release Notes](../v0-227-3)*
- Version: v0.227.2 - *[View Release Notes](../v0-227-2)*
- Version: v0.227.1 - *[View Release Notes](../v0-227-1)*
- Version: v0.227.0 - *[View Release Notes](../v0-227-0)*
- Version: v0.226.0 - *[View Release Notes](../v0-226-0)*
- Version: v0.225.7 - *[View Release Notes](../v0-225-7)*
- Version: v0.225.6 - *[View Release Notes](../v0-225-6)*
- Version: v0.225.5 - *[View Release Notes](../v0-225-5)*
- Version: v0.225.4 - *[View Release Notes](../v0-225-4)*
- Version: v0.225.3 - *[View Release Notes](../v0-225-3)*
- Version: v0.225.2 - *[View Release Notes](../v0-225-2)*
- Version: v0.225.0 - *[View Release Notes](../v0-225-0)*
  * Added execution unit and reference script measures to local transaction monitor snapshots and exposed per-snapshot mempool capacity reporting.
- Version: v0.224.7 - *[View Release Notes](../v0-224-7)*
  * Corrected LeiosFetch endorser block encoding and validation to match the reference node, preserving connection handling for valid replies and rejecting malformed or bare unwrapped block data.
- Version: v0.224.6 - *[View Release Notes](../v0-224-6)*
  * Added an optional block callback that can refuse raw block data before full decoding and pipeline delivery, including blocks expanded from compressed frames.
  * Fixed unsupported and withdrawn Shelley LocalStateQuery requests so clients and servers reject them before wire processing or query execution, based on negotiated protocol versions.
  * Corrected UTxO RPC metadata bounds by clamping out-of-range integers and map keys, and fixed Blake2b validation errors so each hash appears once.
- Version: v0.224.5 - *[View Release Notes](../v0-224-5)*
  * Improved Dijkstra and BLS compatibility, node-to-node handshake negotiation, and stake pool state queries across negotiated node-to-client versions.
- Version: v0.224.4 - *[View Release Notes](../v0-224-4)*
  * Fixed transaction parsing so valid indefinite-length arrays work, three and four component transactions receive the correct classification, Dijkstra detection uses the same decoded transaction data, and malformed arrays are rejected. Fixed Alonzo and Babbage UTxO RPC output so transactions without a datum hash or inline datum omit `Datum`, matching cardano-node behavior.
- Version: v0.224.3 - *[View Release Notes](../v0-224-3)*
- Version: v0.224.2 - *[View Release Notes](../v0-224-2)*
- Version: v0.224.1 - *[View Release Notes](../v0-224-1)*
- Version: v0.224.0 - *[View Release Notes](../v0-224-0)*
- Version: v0.223.1 - *[View Release Notes](../v0-223-1)*
- Version: v0.223.0 - *[View Release Notes](../v0-223-0)*
- Version: v0.222.0 - *[View Release Notes](../v0-222-0)*
  * Reduced local transaction monitor cache memory use and handled transaction ID collisions safely.
  * Aligned fee, size, and minimum coin calculations with `cardano-ledger`; `Mary MinCoinTxOut` now accepts a `TransactionOutput`, which changes the API.
  * Removed the default `Busy` timeout from local transaction submission, so submissions no longer apply that timeout automatically.
  * Added Conway mainnet header validation for protocol versions.
  * Hardened CBOR map decoding against oversized malformed input.
  * Strengthened general constructor decoding against oversized malformed input.
  * Validated TPraos overlay schedules and added `VerifyConfig.TPraosOverlay` for verification configuration.
  * Matched DMQ expiry bounds with protocol behavior.
  * Aligned message submission timeouts with protocol behavior.
  * Resolved handshake negotiation, simultaneous open, and agreed data handling.
  * Updated pipeline draining and result delivery with `LosslessResults` and `ResultsDropped`.
  * Reshaped `LeiosVote` messages to the CIP-0164 three-element form and added `LeiosLegacyVote` for older full-vote offers, changing the wire format.
  * Restricted protocol timers to receiver-only operation and removed default Local State Query and Local Tx Monitor timeouts.
  * Restarted six protocol servers after done messages.
  * Corrected Dijkstra committee proposals that originate from earlier levels.
  * Enabled segmented handshakes.
  * Fixed rolling nonce derivation and combination.
  * Clamped node-to-node transaction ID requests for version 16 and later.
  * Added `PerasVotes` await and server-idle handling with reference timeouts.
  * Hashed transaction-body encodings when no stored CBOR exists to derive transaction IDs.
  * Refined PPUP and MIR edge case handling.
  * Updated constructor encoding to use Plutus-compatible CBOR, changing the encoded wire format.
  * Expanded reference-model test coverage for protocol behavior.
  * Strengthened validation through additional reference-model test coverage.
- Version: v0.221.0 - *[View Release Notes](../v0-221-0)*
- Version: v0.220.4 - *[View Release Notes](../v0-220-4)*
- Version: v0.220.3 - *[View Release Notes](../v0-220-3)*
- Version: v0.220.2 - *[View Release Notes](../v0-220-2)*
- Version: v0.220.1 - *[View Release Notes](../v0-220-1)*
- Version: v0.220.0 - *[View Release Notes](../v0-220-0)*
- Version: v0.219.0 - *[View Release Notes](../v0-219-0)*
- Version: v0.218.3 - *[View Release Notes](../v0-218-3)*
- Version: v0.218.2 - *[View Release Notes](../v0-218-2)*
- Version: v0.218.1 - *[View Release Notes](../v0-218-1)*
- Version: v0.218.0 - *[View Release Notes](../v0-218-0)*
- Version: v0.217.3 - *[View Release Notes](../v0-217-3)*
- Version: v0.217.2 - *[View Release Notes](../v0-217-2)*
- Version: v0.217.1 - *[View Release Notes](../v0-217-1)*
- Version: v0.217.0 - *[View Release Notes](../v0-217-0)*
- Version: v0.216.5 - *[View Release Notes](../v0-216-5)*
- Version: v0.216.4 - *[View Release Notes](../v0-216-4)*
- Version: v0.216.3 - *[View Release Notes](../v0-216-3)*
- Version: v0.216.1 - *[View Release Notes](../v0-216-1)*
- Version: v0.216.0 - *[View Release Notes](../v0-216-0)*
- Version: v0.215.1 - *[View Release Notes](../v0-215-1)*
- Version: v0.215.0 - *[View Release Notes](../v0-215-0)*
- Version: v0.214.0 - *[View Release Notes](../v0-214-0)*
- Version: v0.213.11 - *[View Release Notes](../v0-213-11)*
- Version: v0.213.10 - *[View Release Notes](../v0-213-10)*
- Version: v0.213.9 - *[View Release Notes](../v0-213-9)*
- Version: v0.213.8 - *[View Release Notes](../v0-213-8)*
- Version: v0.213.7 - *[View Release Notes](../v0-213-7)*
- Version: v0.213.6 - *[View Release Notes](../v0-213-6)*
- Version: v0.213.5 - *[View Release Notes](../v0-213-5)*
- Version: v0.213.4 - *[View Release Notes](../v0-213-4)*
- Version: v0.213.3 - *[View Release Notes](../v0-213-3)*
- Version: v0.213.2 - *[View Release Notes](../v0-213-2)*
- Version: v0.213.1 - *[View Release Notes](../v0-213-1)*
- Version: v0.213.0 - *[View Release Notes](../v0-213-0)*
- Version: v0.212.6 - *[View Release Notes](../v0-212-6)*
- Version: v0.212.5 - *[View Release Notes](../v0-212-5)*
- Version: v0.212.4 - *[View Release Notes](../v0-212-4)*
- Version: v0.212.3 - *[View Release Notes](../v0-212-3)*
- Version: v0.212.2 - *[View Release Notes](../v0-212-2)*
- Version: v0.212.1 - *[View Release Notes](../v0-212-1)*
- Version: v0.212.0 - *[View Release Notes](../v0-212-0)*
- Version: v0.211.0 - *[View Release Notes](../v0-211-0)*
- Version: v0.210.0 - *[View Release Notes](../v0-210-0)*
- Version: v0.209.1 - *[View Release Notes](../v0-209-1)*
- Version: v0.209.0 - *[View Release Notes](../v0-209-0)*
- Version: v0.208.5 - *[View Release Notes](../v0-208-5)*
- Version: v0.208.4 - *[View Release Notes](../v0-208-4)*
- Version: v0.208.3 - *[View Release Notes](../v0-208-3)*
- Version: v0.208.2 - *[View Release Notes](../v0-208-2)*
- Version: v0.208.1 - *[View Release Notes](../v0-208-1)*
- Version: v0.208.0 - *[View Release Notes](../v0-208-0)*
- Version: v0.207.5 - *[View Release Notes](../v0-207-5)*
- Version: v0.207.4 - *[View Release Notes](../v0-207-4)*
- Version: v0.207.3 - *[View Release Notes](../v0-207-3)*
- Version: v0.207.2 - *[View Release Notes](../v0-207-2)*
- Version: v0.207.1 - *[View Release Notes](../v0-207-1)*
- Version: v0.207.0 - *[View Release Notes](../v0-207-0)*
- Version: v0.206.2 - *[View Release Notes](../v0-206-2)*
- Version: v0.206.1 - *[View Release Notes](../v0-206-1)*
- Version: v0.206.0 - *[View Release Notes](../v0-206-0)*
- Version: v0.205.7 - *[View Release Notes](../v0-205-7)*
- Version: v0.205.6 - *[View Release Notes](../v0-205-6)*
- Version: v0.205.5 - *[View Release Notes](../v0-205-5)*
- Version: v0.205.4 - *[View Release Notes](../v0-205-4)*
- Version: v0.205.3 - *[View Release Notes](../v0-205-3)*
- Version: v0.205.2 - *[View Release Notes](../v0-205-2)*
- Version: v0.205.1 - *[View Release Notes](../v0-205-1)*
- Version: v0.205.0 - *[View Release Notes](../v0-205-0)*
- Version: v0.204.7 - *[View Release Notes](../v0-204-7)*
- Version: v0.204.6 - *[View Release Notes](../v0-204-6)*
- Version: v0.204.5 - *[View Release Notes](../v0-204-5)*
- Version: v0.204.4 - *[View Release Notes](../v0-204-4)*
- Version: v0.204.3 - *[View Release Notes](../v0-204-3)*
- Version: v0.204.2 - *[View Release Notes](../v0-204-2)*
- Version: v0.204.1 - *[View Release Notes](../v0-204-1)*
- Version: v0.204.0 - *[View Release Notes](../v0-204-0)*
- Version: v0.203.0 - *[View Release Notes](../v0-203-0)*
- Version: v0.202.10 - *[View Release Notes](../v0-202-10)*
- Version: v0.202.9 - *[View Release Notes](../v0-202-9)*
- Version: v0.202.8 - *[View Release Notes](../v0-202-8)*
- Version: v0.202.7 - *[View Release Notes](../v0-202-7)*
- Version: v0.202.6 - *[View Release Notes](../v0-202-6)*
- Version: v0.202.5 - *[View Release Notes](../v0-202-5)*
- Version: v0.202.4 - *[View Release Notes](../v0-202-4)*
- Version: v0.202.3 - *[View Release Notes](../v0-202-3)*
- Version: v0.202.2 - *[View Release Notes](../v0-202-2)*
- Version: v0.202.1 - *[View Release Notes](../v0-202-1)*
- Version: v0.202.0 - *[View Release Notes](../v0-202-0)*
- Version: v0.201.1 - *[View Release Notes](../v0-201-1)*
- Version: v0.201.0 - *[View Release Notes](../v0-201-0)*
- Version: v0.200.0 - *[View Release Notes](../v0-200-0)*
- Version: v0.199.0 - *[View Release Notes](../v0-199-0)*
- Version: v0.198.0 - *[View Release Notes](../v0-198-0)*
- Version: v0.197.0 - *[View Release Notes](../v0-197-0)*
- Version: v0.196.0 - *[View Release Notes](../v0-196-0)*
- Version: v0.195.0 - *[View Release Notes](../v0-195-0)*
- Version: v0.194.0 - *[View Release Notes](../v0-194-0)*
- Version: v0.193.3 - *[View Release Notes](../v0-193-3)*
- Version: v0.193.2 - *[View Release Notes](../v0-193-2)*
- Version: v0.193.1 - *[View Release Notes](../v0-193-1)*
- Version: v0.193.0 - *[View Release Notes](../v0-193-0)*
- Version: v0.192.1 - *[View Release Notes](../v0-192-1)*
- Version: v0.192.0 - *[View Release Notes](../v0-192-0)*
- Version: v0.191.3 - *[View Release Notes](../v0-191-3)*
- Version: v0.191.2 - *[View Release Notes](../v0-191-2)*
- Version: v0.191.1 - *[View Release Notes](../v0-191-1)*
- Version: v0.191.0 - *[View Release Notes](../v0-191-0)*
- Version: v0.190.0 - *[View Release Notes](../v0-190-0)*
- Version: v0.189.5 - *[View Release Notes](../v0-189-5)*
- Version: v0.189.4 - *[View Release Notes](../v0-189-4)*
- Version: v0.189.3 - *[View Release Notes](../v0-189-3)*
- Version: v0.189.2 - *[View Release Notes](../v0-189-2)*
- Version: v0.189.1 - *[View Release Notes](../v0-189-1)*
- Version: v0.189.0 - *[View Release Notes](../v0-189-0)*
- Version: v0.188.1 - *[View Release Notes](../v0-188-1)*
- Version: v0.188.0 - *[View Release Notes](../v0-188-0)*
- Version: v0.187.4 - *[View Release Notes](../v0-187-4)*
- Version: v0.187.3 - *[View Release Notes](../v0-187-3)*
- Version: v0.187.1 - *[View Release Notes](../v0-187-1)*
- Version: v0.187.0 - *[View Release Notes](../v0-187-0)*
- Version: v0.186.3 - *[View Release Notes](../v0-186-3)*
- Version: v0.186.2 - *[View Release Notes](../v0-186-2)*
- Version: v0.183.0 - *[View Release Notes](../v0-183-0)*
- Version: v0.182.0 - *[View Release Notes](../v0-182-0)*
- Version: v0.181.0 - *[View Release Notes](../v0-181-0)*
- Version: v0.180.1 - *[View Release Notes](../v0-180-1)*
- Version: v0.180.0 - *[View Release Notes](../v0-180-0)*
- Version: v0.179.0 - *[View Release Notes](../v0-179-0)*
- Version: v0.178.0 - *[View Release Notes](../v0-178-0)*
- Version: v0.171.0 - *[View Release Notes](../v0-171-0)*
- Version: v0.170.1 - *[View Release Notes](../v0-170-1)*


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
