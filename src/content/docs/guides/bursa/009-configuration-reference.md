---
title: Configuration Reference
description: YAML and environment-variable reference for Bursa `kes-agent` and legacy API security.
---

## Overview

This guide describes Bursa signer and KES-agent configuration. The `signer.backends` settings support the `pkcs11`, `nitro`, `confidential-space`, `sops`, and `armory` signer backends.

## Load a configuration file

The `kes-agent` command accepts a YAML file with `--config`. When the flag is not set, the command reads the path from `BURSA_CONFIG`. If neither source provides a path, Bursa loads environment variables and built-in defaults without a YAML file. Environment variables override matching YAML values.

```bash
bursa kes-agent --config /etc/bursa/config.yaml
```

The command validates the loaded values before it opens either Unix socket. It checks the [remote listener](#remote-listener) settings when it opens that listener, after the Unix sockets. For command usage, see the [API section of the CLI guide](../003-commands#api) and the [kes-agent section of the CLI guide](../003-commands#kes-agent).

## Wallet environment variable

| Environment variable | Default | Behavior |
| --- | --- | --- |
| `BURSA_CONNECTOR` | `false` | Enables the dApp connector backend. |
| `BURSA_LEAN` | `false` | Seeds the lean-node history-expiry setting that Bursa persists on first run only. If `BURSA_LEAN` is unset or cannot be interpreted as a boolean, Bursa uses `false`; after Bursa persists a value, changing or setting this variable does not override the persisted choice. |

## History-expiry API

The ungated history-expiry endpoints read and update the lean-node setting that Bursa persists.

### Get the history-expiry setting

```http
GET /wallet/settings/history-expiry
```

The response has this shape:

```json
{ "enabled": boolean, "restart_required": boolean }
```

### Update the history-expiry setting

```http
PUT /wallet/settings/history-expiry
```

Send the required `enabled` field as a JSON boolean:

```json
{ "enabled": boolean }
```

Malformed JSON or a request without `enabled` returns HTTP `400`. A successful update returns the same `enabled` and `restart_required` response shape as `GET`. Bursa applies history expiry when it constructs the node, so `restart_required` is `true` when the running node has not yet adopted the persisted setting and needs a restart.

## Configuration reference

Add a backend entry under `signer.backends`, set its `type` to the selected backend, and configure the fields that apply to that backend:

| Configuration path | Purpose | Validation |
| --- | --- | --- |
| `signer.backends[].type` | Selects the signer backend. | Set to `pkcs11`, `nitro`, `confidential-space`, `sops`, or `armory`. |
| `signer.backends[].address` | Specifies the endpoint for an attested signer backend. | Set to an `http://`, `https://`, or `unix:///` endpoint. |
| `signer.backends[].module` | Specifies the path to the `PKCS#11` module, including the `.so` file. | Set this field. Bursa rejects an empty value. |
| `signer.backends[].token_label` | Selects the token or slot by its label. | Set this field or `slot`. Bursa requires at least one selection field. |
| `signer.backends[].slot` | Selects a slot by its explicit slot ID. | Set this field or `token_label`. Bursa requires at least one selection field. |
| `signer.backends[].pin_env` | Names the environment variable that contains the user PIN. | Set this field and populate the named environment variable with a nonempty value. Bursa does not read the PIN from plaintext configuration. |
| `signer.backends[].keys[]` | Defines an optional allowlist of token objects. | When present, give every entry a `name` and `type`. |
| `signer.backends[].keys[].name` | Matches the token object's `CKA_LABEL`. | Set this field for each `keys` entry. |
| `signer.backends[].keys[].type` | Assigns a Cardano key type to the matching token object. | Set this field for each `keys` entry. Use `payment`, `stake`, `drep`, `cc-hot`, `cc-cold`, `pool`, or `policy`. |
| `signer.backends[].profile` | Binds a backend to a profile. | Optional. Use 1 to 32 letters, digits, `.`, `_`, `@`, or `-`. For Confidential Space and SOPS, the profile binds the backend. For Nitro, select a profile served by the enclave. |
| `signer.backends[].root_ca_file` | Specifies the AWS Nitro Enclaves root certificate. | Required for `nitro`; use the pinned AWS Nitro root certificate. |
| `signer.backends[].pcrs` | Specifies expected Nitro PCR index and hexadecimal value pairs. | Required for `nitro`; PCR0 must be present and nonzero. |
| `signer.backends[].host_key_file` | Supplies the signer authority key for Nitro challenge-bound signing. | Required for `nitro`; use Ed25519 or ML-DSA-65 authority key material in an owner-only key file. The signer authority must differ from the provisioning authority. |
| `signer.backends[].require_hybrid_tls` | Restricts a supported network signer backend to the `X25519MLKEM768` TLS key exchange. | Defaults to `false`. Use `armory` or another supported backend with a configured address; Bursa rejects unsupported backend types, missing addresses, plaintext endpoints, and Unix endpoints where HTTPS is required. Classical-only peers fail the TLS handshake. |
| `signer.backends[].audience` | Specifies the audience that a Confidential Space attestation token must contain. | Required for `confidential-space`. |
| `signer.backends[].image_digest` | Specifies the required Confidential Space container image digest. | Required for `confidential-space`; use a `sha256:` digest. |
| `signer.backends[].jwks_url` | Specifies the token-signing key set for Confidential Space attestation tokens. | Optional for `confidential-space`; defaults to Google's published token-signing set. |

Profile routing applies to Confidential Space, SOPS, and Nitro backends. A request must select the matching profile, and a Nitro request must name a profile served by the enclave. A request without a profile is usable only when one backend unambiguously holds the key. Each profile keeps independent counter and record scope.

### Profile-bound inventory compatibility

Armory, Confidential Space, and Nitro inventory evidence binds to a non-empty requested profile. The producer and verifier must use versions that support profile-bound inventory together; otherwise, inventory verification fails. Legacy unprofiled behavior remains available when the requested profile is empty. A configured Nitro profile must match a profile served by the enclave.

### Nitro custody persistence

The Nitro proxy role needs `secretsmanager:GetSecretValue`, `secretsmanager:DescribeSecret`, and `secretsmanager:PutSecretValue` while it serves. The proxy persists sealed counter state with every signature. A failed or timed out persistence write makes the proxy stop later signing until an operator restarts or reloads it; after recovery, the proxy accepts a retry only when the payload matches the payload at the stored counter.

The sealed counter state has a version. An older enclave or proxy cannot consume a newer state. To downgrade, restore the prior envelope-only Secrets Manager secret version documented for Nitro custody before starting the older components.

### Confidential Space custody persistence

With `--state-secret`, the Confidential Space workload keeps its wrapped pool key and its sealed counter state together in one Secret Manager secret. Bursa never creates or deletes the secret; create it outside Bursa. Grant the workload's Workload Identity Federation principal, on that secret only, `secretmanager.versions.access`, `secretmanager.versions.add`, `secretmanager.versions.list` and `secretmanager.versions.destroy`, together with Cloud KMS encrypt and decrypt on the wrapping key.

The workload reads the secret once, at startup, and keeps the state in memory from then on. Startup reads the newest version by number rather than the `latest` alias, which is eventually consistent; if the newest version is disabled or destroyed, startup stops instead of loading an older one. A missing secret, a secret without a version, or an empty payload also stops a normal start. In this mode the workload never generates a pool key: only a start with `--import` writes one, and it accepts only a secret whose enabled versions all have an empty payload and that has no disabled version.

The workload seals each counter record under a key derived from the wrapped key's data-encryption key, which it unwraps through Cloud KMS, and binds the record to the pool key, the KMS key name and its profile. A record that is altered or moved to another profile stops startup. Each operational certificate the workload issues adds a new secret version before the certificate is returned; a repeat of the recorded `opcert-next` request writes nothing. After a write the workload destroys the older enabled versions. A failed destroy is logged and retried by the next write. A failed write stops later signing until the workload restarts and reloads the newest version.

Secret Manager cannot add a version conditionally, so run exactly one workload per secret. The signer's watermark in `enforce` mode, not the secret, is the authority that refuses a reissued counter, including after the secret is restored to an older version; in `warn` or `off` mode nothing refuses it. Never restore the secret to an older version or remove it for an existing pool key.

For a per-profile key import, the `bursa-confidential-space-key/3` envelope stores a distinct pool key for each imported profile. The startup `--profile` set must match the imported set exactly. Bursa refuses startup without profiles or with any missing or extra profile. Older releases cannot read the `/3` envelope. A shared-key import can serve several profiles without using that envelope. To add a served profile that was not imported, name it with `--create-profile-counter`.

With `--tls-secret`, the workload reads its HTTPS certificate from a separate Secret Manager secret. The newest version holds one PEM bundle: the certificate chain, leaf first, and exactly one key, with only white space between the blocks. The workload reads the `latest` version once at startup, so rotating the certificate takes a new version and a restart, and a disabled newest version stops startup instead of falling back to an older one. The `latest` alias is eventually consistent, so a restart soon after the new version is added can still load the previous certificate; confirm that the workload presents the new certificate, and restart it again if it does not. Startup also stops when the bundle is empty, is not PEM, holds another block type, or its key does not match the leaf certificate. Grant the workload's principal only `secretmanager.versions.access` on that secret.

### Wallet storage and encryption

Configure wallet persistence and SOPS encryption with the following fields:

| Configuration path | Environment variable | Purpose | Default or requirement |
| --- | --- | --- | --- |
| `storage.backend` | `STORAGE_BACKEND` | Selects the wallet storage backend. | Use `aws` for AWS Secrets Manager or `gcp` for Google Cloud Secret Manager. |
| `aws.secret_prefix` | `AWS_SECRET_PREFIX` | Sets the prefix for wallet secrets in AWS Secrets Manager. | Required when `storage.backend` is `aws`. |
| `aws.kms_key_arn` | `AWS_KMS_KEY_ARN` | Selects an AWS KMS master key for SOPS encryption. | Configure as one SOPS master-key resource when AWS KMS provides the encryption key. |
| `google.project` | `GOOGLE_PROJECT` | Selects the Google Cloud project that contains the wallet secrets. | Set this field when using the `gcp` storage backend. |
| `google.secret_prefix` | `GCP_SECRET_PREFIX` | Sets the namespace prefix for wallet secrets in Google Cloud Secret Manager. | Required and non-empty when `storage.backend` is `gcp`; use only letters, numbers, hyphens, or underscores, and leave room for a wallet name within the combined 255-character Secret Manager ID limit. |
| `age.recipients` | `AGE_RECIPIENTS` | Lists age recipients for SOPS encryption. | Provide recipients as a comma-separated value. |
| `age.require_post_quantum` | `AGE_REQUIRE_POST_QUANTUM` | Requires post-quantum hybrid Age recipients. | Defaults to `false`. When `true`, Bursa rejects non-hybrid recipients for wallet storage and SOPS encryption, and for KES staged-key storage. |
| `storage.allow_unencrypted_wallet_storage` | `STORAGE_ALLOW_UNENCRYPTED_WALLET_STORAGE` | Allows wallet persistence without encryption. | Explicitly enable this opt-in for file storage without a SOPS master key or for SQLite storage. |

The `gcp` backend refuses to start when `google.secret_prefix` is empty or contains characters other than letters, numbers, hyphens, or underscores. Wallet names must use the same characters, and the prefix plus wallet name must fit within the 255-character Secret Manager ID limit. Bursa scopes list, load, save, and delete operations to the configured prefix namespace.

SOPS encryption requires at least one configured master-key resource. Bursa rejects malformed key resources before encryption starts. The unencrypted-storage opt-in permits unencrypted wallet persistence.

Use `age1pq1...` as the post-quantum hybrid recipient format for `age.recipients` and `kes_agent.store.age_recipients`. When `age.require_post_quantum` is `false`, Bursa accepts classical recipients but logs a warning for each one. When it is `true`, Bursa rejects classical recipients during wallet storage initialization, SOPS encryption, or KES staged-key store setup.

## Build requirements

Building Bursa from source requires Go `1.26.8` or newer, in addition to `CGO` and the `pkcs11` build tag for the `PKCS#11` backend.

Compile Bursa with `CGO` enabled and the `pkcs11` build tag to include the `PKCS#11` backend. Without that build tag, Bursa fails fast when a configuration selects this backend and returns:

```text
pkcs11 backend not compiled in (build with -tags pkcs11)
```

The default build does not silently enable `PKCS#11` support.

## Signing constraints

The `PKCS#11` backend keeps private keys on the token and asks the token to produce `Ed25519` signatures. `CIP-8` `COSE` signing does not support this backend. Bursa returns `CodeUnsupported` for `CIP-8` requests that use `PKCS#11` keys.

## Signer startup safety

The `software`/`file` signer backend loads plaintext private key material into process memory. Bursa protects this backend when the signer listens beyond the local machine:

| Configuration path | Environment variable | Default | Behavior |
| --- | --- | --- | --- |
| `signer.allow_insecure_file_backend` | `SIGNER_ALLOW_INSECURE_FILE_BACKEND` | `false` | Explicitly permits a `software`/`file` backend on a non-loopback signer listener. |
| `signer.listen_address` | `SIGNER_LISTEN_ADDRESS` | `""` | Determines whether the signer listener uses a loopback address. |
| `signer.tls_cert_file` | `SIGNER_TLS_CERT_FILE` | `""` | Provides the signer TLS certificate when the listener uses TLS. |
| `signer.tls_key_file` | `SIGNER_TLS_KEY_FILE` | `""` | Provides the signer TLS private key when the listener uses TLS. |
| `signer.client_ca_cert` | `SIGNER_CLIENT_CA_CERT` | `""` | Provides the client CA bundle for mutual TLS. Requires the signer TLS certificate and key. Bursa parses every certificate block and skips complete PEM blocks that are not certificates. |
| `signer.require_client_cert` | `SIGNER_REQUIRE_CLIENT_CERT` | `false` | Requires every TLS connection to present a client certificate that the configured CA verifies. When `false` with `client_ca_cert` set, a client certificate remains optional and connections without one use the next configured authentication mode. |
| `signer.require_cn_only_subject` | `SIGNER_REQUIRE_CN_ONLY_SUBJECT` | `false` | Enables the opt-in CommonName-only subject check for mTLS caller identities that use the CommonName fallback. Requires `client_ca_cert`; the subject must contain exactly one non-empty CommonName and no other attributes. |
| `signer.require_hybrid_tls` | `SIGNER_REQUIRE_HYBRID_TLS` | `false` | Restricts the listener to the `X25519MLKEM768` TLS key exchange. Requires both TLS files and refuses classical-only peers. |

For a configured `software`/`file` backend, Bursa refuses startup when `signer.listen_address` is non-loopback unless `signer.allow_insecure_file_backend` is `true`. The empty `signer.listen_address` value means all interfaces and counts as non-loopback for this check. A loopback listener or an explicit `true` opt-in permits startup, but Bursa emits a warning whenever the backend is in use. Use a custody backend such as `Vault` or `SOPS` instead of plaintext key material in production.

The signer TLS listener requires TLS 1.3 or later. When `signer.require_hybrid_tls` is `true`, Bursa requires both TLS files, refuses plaintext or incomplete TLS configuration, and rejects classical-only peers during the TLS handshake.

For new TLS handshakes, Bursa re-reads `signer.tls_cert_file`, `signer.tls_key_file`, and `signer.client_ca_cert` after a file change. Publish each replacement as a complete file. A failed certificate or key load keeps the last certificate and key that loaded together; a failed client CA load keeps the last valid CA pool. Established TLS sessions continue without interruption. Reloading preserves TLS 1.3 and HTTP/2 behavior.

When `signer.client_ca_cert` is set, Bursa verifies client certificates during the TLS handshake and maps the caller only from the verified leaf certificate: it uses the first URI SAN, then the first DNS SAN, then the Subject CommonName. Bursa refuses an unverified peer certificate. The signer requires a verified client certificate on every connection when `signer.require_client_cert` is `true`; when it is `false`, a client certificate is optional and a connection without one can use the next configured authentication mode.

The signer parses the `client_ca_cert` bundle with the skip-other rule. It skips complete non-certificate PEM blocks, such as an X509 CRL, but every certificate block must be complete and parseable. An incomplete certificate block, an unparsable certificate, or a failed reload leaves the previous CA pool active. When `signer.require_cn_only_subject` is `true`, the signer applies the CommonName fallback only when the certificate has no URI or DNS SAN, and accepts it only when the subject has exactly one non-empty CommonName and no other subject attributes.

### Signer request authentication

Configure `signer.authorized_keys` to authenticate signed signer API requests:

| Configuration path | Purpose | Default or requirement |
| --- | --- | --- |
| `signer.authorized_keys` | Lists callers that can authenticate signed signer API requests. | Optional. Configure one entry for each authorized caller. |
| `signer.authorized_keys[].caller` | Identifies the caller named by `X-Bursa-Key`. | Set a caller identifier. |
| `signer.authorized_keys[].algorithm` | Selects the request-signing algorithm. | Defaults to `ed25519`. Set `ed25519` or `mldsa65`. |
| `signer.authorized_keys[].public_key_hex` | Provides the caller's public key in hexadecimal form. | Set exactly one of this field or `ed25519_pubkey_hex`. Use it with either supported algorithm. |
| `signer.authorized_keys[].ed25519_pubkey_hex` | Provides a legacy Ed25519 caller public key in hexadecimal form. | Set exactly one of this field or `public_key_hex`. Use it only with `algorithm: ed25519`. |

Each authorized key must set exactly one public-key field. Bursa rejects an unknown algorithm, an algorithm and key field that do not match, or both key fields during startup. Ed25519 requests require a 64-byte raw signature, and ML-DSA-65 requests require a 3309-byte raw signature. The `X-Bursa-Signature` header carries the exact hexadecimal representation of the raw signature, so the header must contain 128 hexadecimal characters for Ed25519 or 6618 hexadecimal characters for ML-DSA-65.

## Signer JWT authentication

Configure at most one signer bearer-token trust source. Bursa requires a non-empty audience when an operator configures `signer.jwt_secret` or `signer.jwks_url`, and every bearer token must carry the same value in its `aud` claim. Bursa fails startup without the audience and rejects a token with a missing or mismatched audience. `signer.jwt_issuer` remains optional; if an operator omits it, Bursa accepts any issuer and logs a warning.

| Configuration path | Environment variable | Purpose | Default or requirement |
| --- | --- | --- | --- |
| `signer.jwt_secret` | `SIGNER_JWT_SECRET` | Authenticates bearer tokens with an HS256 secret. | Use instead of `signer.jwks_url`; provide at least 32 bytes. |
| `signer.jwks_url` | `SIGNER_JWKS_URL` | Authenticates bearer tokens through a JWKS endpoint. | Use instead of `signer.jwt_secret`. |
| `signer.jwt_audience` | `SIGNER_JWT_AUDIENCE` | Matches the required `aud` claim in bearer tokens. | Required when an operator configures `signer.jwt_secret` or `signer.jwks_url`. |
| `signer.jwt_issuer` | `SIGNER_JWT_ISSUER` | Restricts the issuer that bearer tokens can contain. | Optional when any issuer is acceptable. |

For operators troubleshooting token rejection, the signer JWT v5.4.0 validator rejects any JWT segment containing carriage-return or line-feed characters, treats a `MapClaims` `exp` value of `0` as expired, and rejects an invalid `aud` claim type with `ErrInvalidType`. Expired-token diagnostics include how long ago the token expired.

## Signer watermark

Configure `signer.watermark` to store signer safety watermarks and operational certificate issue counters. The `mem` backend keeps this state in memory, `file` stores it in SQLite, and `postgres` stores it in a durable PostgreSQL database that multiple signer replicas can share.

| Configuration path | Purpose | Default or requirement |
| --- | --- | --- |
| `signer.watermark.type` | Selects the watermark store. | Bursa supports `mem`, `file`, and `postgres`. |
| `signer.watermark.path` | Specifies the SQLite database path for the file store. | Required when `signer.watermark.type` is `file`. |
| `signer.watermark.dsn` | Provides the PostgreSQL connection string directly. | Acts as the fallback when `dsn_env` is not configured. |
| `signer.watermark.dsn_env` | Names an environment variable that contains the PostgreSQL connection string. | Takes precedence over `dsn`; the named variable must contain a nonempty value or Bursa returns an error. A `postgres` store requires a DSN from this variable or from `dsn`. |
| `signer.watermark.mode` | Controls the operational certificate issue-counter guard. | Defaults to `enforce`; set `off`, `warn`, or `enforce`. |

The `mem` store is valid only with `warn` or `off`. The `enforce` mode requires durable `file` or `postgres` storage. Bursa treats an empty mode as `enforce` and coerces an unrecognized mode to `enforce`, so `mem` fails startup in either case. A `postgres` store requires `dsn` or `dsn_env`.

Use the `postgres` store when signer replicas must share the same authoritative watermark and counter state. Point every replica guarding the same keys to that database. The database role must be able to create the watermark tables and read from and write to them. Keep credentials out of committed YAML, and configure verified TLS for remote database connections as appropriate for the deployment.

```yaml
signer:
  watermark:
    type: postgres
    mode: enforce
    dsn_env: BURSA_SIGNER_WATERMARK_DSN
```

Provide the DSN through the named environment variable rather than embedding a password in the YAML file:

```bash
export BURSA_SIGNER_WATERMARK_DSN='postgres://bursa@db.example.com:5432/bursa?sslmode=verify-full'
```

The `mode` setting applies the issue-counter guard separately for each cold key:

- `enforce` requires each operational certificate `issue_counter` to be strictly greater than the highest stored counter for that cold key. Bursa rejects equal or lower counters.
- `warn` records and logs an equal or lower counter regression, but Bursa still returns a signature.
- `off` disables the issue-counter guard.

## Operational certificate signer policy

Add `opcert` to `signer.keys[].allowed_requests` to permit `POST /v1/sign` requests with `type: opcert`. Bursa denies the request when the key has no policy or when the policy omits `opcert`.

```yaml
signer:
  keys:
    - hash: "0000000000000000000000000000000000000000000000000000000000"
      allowed_requests:
        - opcert
```

Operational-certificate authorization also requires an explicit caller grant. List the cold key in the caller's `keys`, then list that same cold key under `opcerts[].key`. Each opcert grant must include `kes_vkeys`, `kes_agents`, or both. `kes_vkeys` is an explicit per-vkey allowlist. `kes_agents` trusts a KES agent that stages keys for the cold key.

```yaml
signer:
  callers:
    - subject: producer.example
      keys:
        - "000000000000000000000000000000000000000000000000000000000000"
      opcerts:
        - key: "000000000000000000000000000000000000000000000000000000000000"
          kes_vkeys:
            - "1111111111111111111111111111111111111111111111111111111111111111"
          kes_agents:
            - spki_sha256: "2222222222222222222222222222222222222222222222222222222222222222"
              profile: "pool-a" # optional: restrict this pin to the agent profile
```

| Configuration path | Requirement | Result when missing or invalid |
| --- | --- | --- |
| `signer.callers[].keys[]` | Include the cold key that the caller may use for operational certificates. | Bursa denies the caller's operational-certificate request. |
| `signer.callers[].opcerts[].key` | Match a cold key in the same caller's `keys` list. | Bursa rejects the caller grant or denies the request. |
| `signer.callers[].opcerts[].kes_vkeys[]` | Optionally list each exact staged KES verification key that the caller may certify without an attestation. | Bursa denies an unlisted KES verification key when the request has no attestation. |
| `signer.callers[].opcerts[].kes_agents[]` | Optionally trust an agent for this cold key. Each entry requires `spki_sha256`, which normally matches the attested KES listener's `server_spki_sha256`; when `staged_key_attestation_key_file` is set, use the `attestation_spki_sha256` value instead. Entries may include `profile`. | Bursa requires the pin to decode to exactly 64 hexadecimal characters (32 bytes) and rejects duplicate SPKI pins for one cold-key grant, even when their `profile` values differ. |

Every opcert grant must contain `kes_vkeys`, `kes_agents`, or both. The signer rejects a grant with neither list during startup.

An opcert `POST /v1/sign` request may include the optional `attestation` object returned by `bursa kes-agent control gen-staged-key --attestation-out`. When present, the signer verifies the attestation signature and requires the attestation to match the requested `kes_vkey`, the cold-key hash, and a configured `kes_agents[]` SPKI pin. When a pin includes `profile`, the attestation profile must match it. Set `signer.require_mldsa65_staged_key_attestation` to require an ML-DSA-65 staged-key attestation; it defaults to `false`, and the signer returns HTTP `403` with `opcert attestation refused: attestation is not signed by an ML-DSA-65 key` for a classical attestation. The signer refuses a present but invalid attestation, even when the requested vkey also appears in `kes_vkeys`; requests without an attestation continue through the explicit `kes_vkeys` path.

## Signer health endpoints

`/healthz` provides static liveness and always returns HTTP `200`.

`/readyz` serves a cached result from a background watermark probe. Bursa runs the probe every 10 seconds with a three-second bound. The initial pending result, an unreachable or non-writable store, and a stale result return HTTP `503`; a healthy and current result returns HTTP `200`. Repeated `/readyz` requests read the cached result and do not initiate writes to the watermark store. An in-memory store has no external dependency and remains ready with HTTP `200`.

## Metrics listener

Bursa serves `/metrics`, `/healthz`, and `/readyz` from the global metrics listener.

| Configuration path | Environment variable | Purpose | Default or requirement |
| --- | --- | --- | --- |
| `metrics.address` | `METRICS_LISTEN_ADDRESS` | Selects the host interface for the metrics and health listener. | An empty value resolves to `127.0.0.1`. Set a hostname, IP address, wildcard address such as `0.0.0.0`, or pod address. Do not include a port in the host value; Bursa rejects it. |
| `metrics.port` | `METRICS_LISTEN_PORT` | Selects the TCP port for the metrics and health listener. | Defaults to `8081`. Set `0` to disable the listener. |

The KES `ready` probe uses a loopback-reachable address when the listener binds to a wildcard address and uses the configured host for other explicit addresses. The probe bypasses environment proxy settings when it requests `/readyz`.

## `kes_agent`

Configure the daemon under the `kes_agent` YAML key. Each single-pool field also accepts the corresponding `KESAGENT_*` environment variable. Bursa reads `kes_agent.profiles` and `kes_agent.store` from YAML only, and profile fields, including `kes_agent.profiles[].network_magic`, require YAML configuration.

| YAML key | Environment variable | Purpose | Default or requirement |
| --- | --- | --- | --- |
| `kes_agent.mode` | `KESAGENT_MODE` | Select `serve-key` to provide the current KES signing key to the producer, or `sign` to sign block headers without releasing the key. | Set to `serve-key` or `sign`. |
| `kes_agent.service_socket` | `KESAGENT_SERVICE_SOCKET` | Connect the block producer through this Unix socket. | Set a service socket path. |
| `kes_agent.control_socket` | `KESAGENT_CONTROL_SOCKET` | Run KES key management commands through this Unix socket. | Set a control socket path different from `service_socket`. |
| `kes_agent.service_socket_mode` | `KESAGENT_SERVICE_SOCKET_MODE` | Octal permission mode for the service socket. Group access can support a producer that runs under a different user ID. | Use `0600` by default; do not grant write access to other users. |
| `kes_agent.control_socket_mode` | `KESAGENT_CONTROL_SOCKET_MODE` | Octal permission mode for the control socket. | Use `0600` by default; do not grant group or other write access. |
| `kes_agent.cold_vkey_file` | `KESAGENT_COLD_VKEY_FILE` | Load the pool cold verification key from a `cardano-cli` text envelope, raw bytes, or hex input. | Provide this field or `cold_vkey_hex`. |
| `kes_agent.cold_vkey_hex` | `KESAGENT_COLD_VKEY_HEX` | Load the pool cold verification key from inline hexadecimal input. | Provide this field or `cold_vkey_file`; Bursa uses inline hex when both are set. |
| `kes_agent.system_start` | `KESAGENT_SYSTEM_START` | Set the Shelley genesis system start. | Set an RFC3339 timestamp. |
| `kes_agent.network_magic` | `KESAGENT_NETWORK_MAGIC` | Set an optional unsigned 32-bit network magic value. Bursa includes a non-zero value in the network scope as `/magic=<n>`. | Optional. A value of `0` or an unset value preserves the legacy scope. |
| `kes_agent.shelley_start_slot` | `KESAGENT_SHELLEY_START_SLOT` | Set the first Shelley slot for networks whose earlier era used a different slot length. | Set this with `shelley_start_time` when the target network requires a Shelley anchor. |
| `kes_agent.shelley_start_time` | `KESAGENT_SHELLEY_START_TIME` | Set the wall clock time of `shelley_start_slot`. | Set this with `shelley_start_slot` when the target network requires a Shelley anchor. |
| `kes_agent.slot_length` | `KESAGENT_SLOT_LENGTH` | Set the wall clock length of one slot in seconds. | Bursa uses `1` by default; set a positive value. |
| `kes_agent.slots_per_kes_period` | `KESAGENT_SLOTS_PER_KES_PERIOD` | Set the number of slots in one KES period. | Set a value greater than `0`. |
| `kes_agent.max_clock_skew` | `KESAGENT_MAX_CLOCK_SKEW` | Limit how far a requested header may be ahead of the agent clock. | Bursa uses `5s` by default; set a Go duration. |
| `kes_agent.max_kes_evolutions` | `KESAGENT_MAX_KES_EVOLUTIONS` | Limit the number of operational certificate evolutions. | Bursa uses `62` by default. |
| `kes_agent.evolve_interval` | `KESAGENT_EVOLVE_INTERVAL` | Set the scheduler interval as a Go duration, such as `1m`. | Bursa uses `1m` by default; set a Go duration. |
| `kes_agent.guard_file` | `KESAGENT_GUARD_FILE` | Store the monotonic KES period guard at this durable path. | Set a durable path; leave unset with a [shared store](#shared-store). |

### Sign mode header body validation

Set `kes_agent.mode: sign` when a producer sends header bodies for signing. Bursa accepts two forms:

- A Praos (`Babbage` or `Conway`) header body with exactly 10 top-level CBOR fields.
- A native Dijkstra header body with exactly 12 top-level CBOR fields.

The producer must encode the complete `message` body as untagged CBOR with no trailing bytes. Bursa rejects every other top-level field count, including oversized arrays, malformed bodies, and tagged bodies, before it selects a profile or evaluates guard and authentication rules. For a 12-field Dijkstra body, the `leios_announcement` announcement size must use an unsigned CBOR wire type; Bursa rejects non-unsigned encodings.

A rejected body leaves the period-floor and signed-slot guard state unchanged. Profile routing uses the same strict parser as signing, and a successful signature covers the exact original request bytes rather than a re-encoded body. After the body passes this validation boundary, the existing period, issuer, operational-certificate, and slot protections remain authoritative.

For the request and response exchange, see the [KES agent section of the CLI guide](../003-commands#kes-agent) and the [KES agent wire protocol](https://github.com/blinklabs-io/bursa/blob/main/docs/signer/kes-agent-protocol.md).

The daemon requires different service and control socket paths. It accepts octal socket modes and defaults both modes to owner-only `0600` access. A service socket can grant group access when the producer needs a different user ID, but it cannot grant write access to other users. The control socket must remain owner-only for write access because it accepts commands that can install or remove KES keys.

Without [`kes_agent.profiles`](#profiles), these single-pool fields form one profile named `default`. Bursa copies `kes_agent.network_magic` into the runtime `default` profile. The value affects duplicate identity and shared guard and key-store scopes; `0` or an unset value retains the legacy scope. The daemon then requires one cold verification key from `cold_vkey_file` or `cold_vkey_hex`. The key must resolve to 32 bytes. It requires `system_start` in RFC3339 format, a positive `slot_length`, a nonzero `slots_per_kes_period`, and, unless a [shared store](#shared-store) is configured, a durable `guard_file` path before startup can continue.

Without a shared store, Bursa refuses KES-agent startup when `kes_agent.guard_file` is empty. The period guard persists the highest KES period that the agent authorizes, restores that period after a restart, and refuses a period rollback. The daemon does not support an in-memory fallback for this guard.

```yaml
kes_agent:
  mode: sign
  service_socket: /run/bursa/kes-agent.sock
  control_socket: /run/bursa/kes-agent-control.sock
  service_socket_mode: "0660"
  control_socket_mode: "0600"
  cold_vkey_file: /etc/bursa/pool-cold.vkey
  system_start: "2022-03-31T00:00:00Z"
  network_magic: 0
  slot_length: 1
  slots_per_kes_period: 129600
  max_kes_evolutions: 62
  evolve_interval: 1m
  guard_file: /var/lib/bursa/kes-period.guard
```

### Remote listener

Set `kes_agent.attested_listen_address` to serve `sign` mode to a block producer on another host over TCP. The agent keeps serving its Unix sockets as well. The listener uses TLS by default. Add these keys to the `kes_agent` block alongside the socket settings.

| YAML key | Environment variable | Purpose | Default or requirement |
| --- | --- | --- | --- |
| `kes_agent.attested_listen_address` | `KESAGENT_ATTESTED_LISTEN_ADDRESS` | Serve `sign` mode to a remote producer on this TCP address, such as `:7000`. | Optional; leave unset to serve only the Unix sockets. Requires `kes_agent.mode` set to `sign`. |
| `kes_agent.attested_tls_cert_file` | `KESAGENT_ATTESTED_TLS_CERT_FILE` | Present the server TLS certificate from this file on the remote listener. | Required with `attested_tls_key_file` unless `attested_plaintext` is `true`. |
| `kes_agent.attested_tls_key_file` | `KESAGENT_ATTESTED_TLS_KEY_FILE` | Present the server TLS private key from this file on the remote listener. | Required with `attested_tls_cert_file` unless `attested_plaintext` is `true`. On Unix, Bursa refuses a key file that grants group or other access. |
| `kes_agent.attested_client_ca_file` | `KESAGENT_ATTESTED_CLIENT_CA_FILE` | Verify producer client certificates against the CA certificates in this PEM file. | Optional. When set, every connection must present a client certificate that this CA verifies; when unset, the listener does not request client certificates. The file must contain at least one certificate. |
| `kes_agent.control_client_spki_sha256` | `KESAGENT_CONTROL_CLIENT_SPKI_SHA256` | Allow pinned client certificates to open remote control sessions for the implicit `default` profile. | Optional. Each value is a SHA-256 SPKI digest written as exactly 64 hexadecimal characters. When `kes_agent.profiles` is set, configure `kes_agent.profiles[].control_client_spki_sha256` in YAML for each profile instead; Bursa rejects the top-level value. Bursa requires verified client certificates on the attested TLS listener. |
| `kes_agent.sign_client_spki_sha256` | `KESAGENT_SIGN_CLIENT_SPKI_SHA256` | Allow pinned client certificates to open remote signing sessions for the implicit `default` profile. | Optional. Each value is a SHA-256 SPKI digest written as exactly 64 hexadecimal characters. When `kes_agent.profiles` is set, configure `kes_agent.profiles[].sign_client_spki_sha256` in YAML for each profile instead; Bursa rejects the top-level value. Bursa requires verified client certificates on the attested TLS listener. |
| `kes_agent.control_client_common_names` | `KESAGENT_CONTROL_CLIENT_COMMON_NAMES` | Allow verified client certificates whose CommonName matches a listed value to open remote control sessions for the implicit `default` profile. | Optional. Bursa trims each value, rejects an empty value, and matches values exactly and case-sensitively. The list requires `attested_client_ca_file` and a verified client certificate. When `kes_agent.profiles` is set, configure `kes_agent.profiles[].control_client_common_names` in YAML for each profile instead; Bursa rejects the top-level value. |
| `kes_agent.sign_client_common_names` | `KESAGENT_SIGN_CLIENT_COMMON_NAMES` | Allow verified client certificates whose CommonName matches a listed value to open remote signing sessions for the implicit `default` profile. | Optional. Bursa trims each value, rejects an empty value, and matches values exactly and case-sensitively. The list requires `attested_client_ca_file` and a verified client certificate. When `kes_agent.profiles` is set, configure `kes_agent.profiles[].sign_client_common_names` in YAML for each profile instead; Bursa rejects the top-level value. |
| `kes_agent.attested_plaintext` | `KESAGENT_ATTESTED_PLAINTEXT` | Serve the remote listener on plain TCP instead of TLS. | Defaults to `false`. When `true`, leave `attested_tls_cert_file`, `attested_tls_key_file`, and `attested_client_ca_file` unset. |
| `kes_agent.attested_require_hybrid_tls` | `KESAGENT_ATTESTED_REQUIRE_HYBRID_TLS` | Restricts the attested listener to the `X25519MLKEM768` TLS key exchange. | Defaults to `false`. Requires `attested_listen_address` with TLS and refuses `attested_plaintext`; classical-only peers fail the TLS handshake. |
| `kes_agent.attestation_provider` | `KESAGENT_ATTESTATION_PROVIDER` | Name the attestation verifier that the producer must use. | Required when `attested_listen_address` is set. The `none` provider sends no attestation evidence. |
| `kes_agent.attester_address` | `KESAGENT_ATTESTER_ADDRESS` | Reach the attestation adapter inside the protected workload that produces nonce-bound evidence. | Required for every provider except `none`, which rejects it. Use an `https://` URL, a loopback `http://` URL, or a `unix://` socket URL. |
| `kes_agent.staged_key_attestation_key_file` | `KESAGENT_STAGED_KEY_ATTESTATION_KEY_FILE` | Loads the ML-DSA-65 identity seed for staged-key attestations. | Optional and usable only in `sign` mode. Provide a file containing exactly 64 hexadecimal characters. |
| `kes_agent.require_staged_key_attestation_key` | `KESAGENT_REQUIRE_STAGED_KEY_ATTESTATION_KEY` | Requires the ML-DSA-65 staged-key attestation identity. | Defaults to `false`. In `sign` mode, Bursa refuses startup without `staged_key_attestation_key_file`; in `serve-key` mode, Bursa refuses this setting. |

With TLS, the listener requires TLS 1.3 and a certificate and key. When `attested_require_hybrid_tls` is `true`, the listener permits only `X25519MLKEM768` and refuses classical-only peers. The agent checks `attested_tls_cert_file`, `attested_tls_key_file`, and `attested_client_ca_file` at each new TLS handshake and reloads changed files for that handshake; established sessions continue. Publish each replacement as a complete file. A failed certificate or key load keeps the last certificate and key that loaded together, and a failed client CA load keeps the last valid CA pool. TLS 1.3 behavior remains unchanged.

The KES-agent client CA bundle uses strict parsing: every PEM block must be a complete, parseable certificate. Truncated or unparsable certificates, non-certificate PEM blocks, and trailing partial fragments cause the bundle load to fail as a whole. A failed reload keeps the previous CA pool active. At startup and after a TLS key reload, the agent logs the SHA-256 fingerprint of the served certificate's public key as `server_spki_sha256`; a producer can pin that value for the TLS listener.

When no `staged_key_attestation_key_file` is configured, staged-key attestations use the active attested-listener TLS key and follow TLS key rotations. The agent prints `server_spki_sha256` for that identity. When a dedicated ML-DSA-65 key is configured, staged-key generation prints `attestation_spki_sha256` for that separate attestation identity, and signer grants must pin that value; TLS key rotation does not change the dedicated attestation identity. With `attested_plaintext`, the agent does not authenticate the remote peer. Bursa exits at startup when a remote listener setting is invalid.

The control and signing lists grant separate authorities. Each role can use its SPKI list, its CommonName list, or both; CommonName and SPKI entries can coexist for the same role. For a CommonName entry, the verified client certificate must have a subject with exactly one non-empty CommonName and no other attributes; SANs do not participate in this match. A control entry does not grant signing authority, and a signing entry does not grant control authority. Remote attested control supports only `info`, `gen-staged-key`, and `install-key`; `drop-key` remains available only through the local control socket. Bursa cannot admit a remote session through either role list over plaintext or TLS without a verified client certificate from `attested_client_ca_file`.

```yaml
kes_agent:
  mode: sign
  attested_listen_address: ":7000"
  attested_tls_cert_file: /etc/bursa/kes-agent/tls.crt
  attested_tls_key_file: /etc/bursa/kes-agent/tls.key
  attested_client_ca_file: /etc/bursa/kes-agent/client-ca.crt
  # Publish complete certificate, key, and CA files; the next TLS handshake reloads changes.
  # sign_client_common_names: ["producer-a"]
  # control_client_common_names: ["kes-rotator"]
  attestation_provider: none
```

### Profiles

Set `kes_agent.profiles` to serve several pools from one agent, on one network or on several. Each entry is one pool on one network. Configure profiles in YAML only.

| Configuration path | Purpose | Default or requirement |
| --- | --- | --- |
| `kes_agent.profiles[].name` | Names the profile. | Required and unique. Use 1 to 64 letters, digits, `.`, `_`, or `-`, starting with a letter or digit. |
| `kes_agent.profiles[].cold_vkey_file` | Loads the pool cold verification key from a `cardano-cli` text envelope, raw bytes, or hex input. | Provide this field or `cold_vkey_hex`. |
| `kes_agent.profiles[].cold_vkey_hex` | Loads the pool cold verification key from inline hexadecimal input. | Provide this field or `cold_vkey_file`; Bursa uses inline hex when both are set. |
| `kes_agent.profiles[].system_start` | Sets the Shelley genesis system start. | Required; set an RFC3339 timestamp. |
| `kes_agent.profiles[].network_magic` | Provides an optional unsigned 32-bit network magic value that distinguishes profiles that otherwise share a cold verification key and `system_start`. | Optional; use `0` or leave unset for the legacy scope. |
| `kes_agent.profiles[].shelley_start_slot` | Sets the first Shelley slot. | Set with `shelley_start_time` on networks whose Byron era used longer slots, such as `4492800` on mainnet and `86400` on preprod. Without them, Bursa counts slots from `system_start` at `slot_length`. |
| `kes_agent.profiles[].shelley_start_time` | Sets the time of the first Shelley slot. | Set with `shelley_start_slot` as an RFC3339 timestamp, such as `2020-07-29T21:44:51Z` on mainnet and `2022-06-21T00:00:00Z` on preprod. |
| `kes_agent.profiles[].slot_length` | Sets the wall clock length of one slot in seconds. | Bursa uses `1` by default; set a positive value. |
| `kes_agent.profiles[].slots_per_kes_period` | Sets the number of slots in one KES period. | Set a value greater than `0`. |
| `kes_agent.profiles[].max_kes_evolutions` | Limits the number of operational certificate evolutions. | Bursa uses `62` by default. |
| `kes_agent.profiles[].max_clock_skew` | Sets how far ahead of the agent's clock a header's slot can be before `sign` refuses it. | Bursa uses `5s` by default; set a positive Go duration. |
| `kes_agent.profiles[].guard_file` | Stores the profile's monotonic KES period guard at this durable path. | Required with the default file store; leave unset with a [shared store](#shared-store). Each profile needs its own file. |
| `kes_agent.profiles[].control_client_spki_sha256` | Allows pinned client certificates to open remote control sessions for this profile. | Optional. Each value must contain exactly 64 hexadecimal characters. Requires `attested_client_ca_file` and a verified client certificate; configure in YAML only. |
| `kes_agent.profiles[].sign_client_spki_sha256` | Allows pinned client certificates to open remote signing sessions for this profile. | Optional. Each value must contain exactly 64 hexadecimal characters. Requires `attested_client_ca_file` and a verified client certificate; configure in YAML only. |
| `kes_agent.profiles[].control_client_common_names` | Allows verified client certificates with a listed CommonName to open remote control sessions for this profile. | Optional. Bursa trims each value, rejects an empty value, and matches values exactly and case-sensitively. Requires `attested_client_ca_file` and a verified client certificate; configure in YAML only. |
| `kes_agent.profiles[].sign_client_common_names` | Allows verified client certificates with a listed CommonName to open remote signing sessions for this profile. | Optional. Bursa trims each value, rejects an empty value, and matches values exactly and case-sensitively. Requires `attested_client_ca_file` and a verified client certificate; configure in YAML only. |

When `profiles` is set, leave the top-level single-pool fields unset: `cold_vkey_file`, `cold_vkey_hex`, `system_start`, `network_magic`, `shelley_start_slot`, `shelley_start_time`, `slots_per_kes_period`, `max_clock_skew`, `guard_file`, `control_client_spki_sha256`, `sign_client_spki_sha256`, `control_client_common_names`, and `sign_client_common_names`. Leave `slot_length` and `max_kes_evolutions` at their defaults of `1` and `62`. Bursa refuses startup when any of these top-level fields is set, and asks for the setting in each profile instead.

Bursa also refuses startup when two profiles share a guard file, including the same file reached through a symbolic or hard link, and when two profiles have the same cold verification key and the same resulting network scope. Profiles with different non-zero `network_magic` values and the same cold verification key and `system_start` can coexist. Profiles with the same `network_magic`, or with both values set to zero or left unset, still conflict. All replicas serving one profile identity must use the same `network_magic`. A different `system_start` or `network_magic` distinguishes networks that use one cold key. The `serve-key` mode takes exactly one profile; serve several pools in `sign` mode.

```yaml
kes_agent:
  mode: sign
  service_socket: /run/bursa/kes-agent.sock
  control_socket: /run/bursa/kes-agent-control.sock
  profiles:
    - name: pool-a
      cold_vkey_file: /etc/bursa/pool-a-cold.vkey
      system_start: "2022-10-25T00:00:00Z"
      slots_per_kes_period: 129600
      guard_file: /var/lib/bursa/pool-a.guard
    - name: pool-b
      cold_vkey_file: /etc/bursa/pool-b-cold.vkey
      system_start: "2022-10-25T00:00:00Z"
      slots_per_kes_period: 129600
      guard_file: /var/lib/bursa/pool-b.guard
```

### Shared store

Set `kes_agent.store` to keep every profile's KES period floor and signed slot records in a shared store instead of guard files. Use PostgreSQL when several agent replicas must share one store, or use SQLite for one agent on one host without a PostgreSQL server. Bursa derives each profile's network scope from `system_start` and `network_magic`; a non-zero value adds `/magic=<n>`. The scope separates the period floor and signed-slot records and, when shared KES keys are configured, the stored shared KES keys. The store applies to the single-pool `default` profile as well as to `profiles`. Configure the store in YAML only.

| Configuration path | Purpose | Default or requirement |
| --- | --- | --- |
| `kes_agent.store.type` | Selects where the agent keeps each profile's slot guard. | Defaults to `file`, which uses each profile's `guard_file`. Set `postgres` to use a shared PostgreSQL database, or `sqlite` to use a single-host SQLite file. Bursa rejects other values. |
| `kes_agent.store.path` | Specifies the SQLite database file path. | Configure this field when `type` is `sqlite`. Use a real filesystem path; Bursa rejects `:memory:`, paths beginning with `file:`, and paths containing `?`. |
| `kes_agent.store.dsn_env` | Names an environment variable that contains the PostgreSQL connection string. | Configure this field when `type` is `postgres`; the named variable must contain a nonempty value. Bursa rejects this field with the `file` or `sqlite` store. A non-loopback database host requires `sslmode=verify-full`. |
| `kes_agent.store.age_recipients` | Lists the age recipients that the agent uses to seal each staged KES signing key before storing it in the shared store. | Set together with `age_identity_file`, and only when `type` is `postgres` or `sqlite`. |
| `kes_agent.store.age_identity_file` | Specifies the file of age identities that the agent uses to unseal the installed KES key. | Set together with `age_recipients`, and only when `type` is `postgres` or `sqlite`. On Unix, Bursa refuses a file that grants group or other access. |
| `kes_agent.store.key_poll_interval` | Sets how often the agent checks the shared store for a newly installed key. | Bursa uses `10s` by default; set a positive Go duration. Requires `age_recipients` and `age_identity_file`. |

With the `postgres` or `sqlite` store, leave `guard_file` unset at the top level and in every profile. Bursa refuses startup when a guard file is set next to the shared store rather than ignoring it, including an incompatible per-profile guard file with the `sqlite` store.

For the `sqlite` store, configure `path` as a filesystem path. Bursa rejects `:memory:`, `file:` paths, and paths containing `?`. Bursa creates the SQLite file with owner-only access. At startup, Bursa refuses an existing database file that has group or other access, is a symlink, or is not a regular file, including a FIFO. Bursa applies the same checks to existing `-wal`, `-shm`, and `-journal` side files. These checks keep the guard state and any sealed key protected from other users and processes.

Without `age_recipients` and `age_identity_file`, the shared store keeps only the slot guard and the agent keeps its KES key in memory only. With both settings, PostgreSQL stores the sealed installed key for replicas to unseal, while SQLite stores it in its file and reloads it after a restart. The age pair works with both shared store types.

A zero or unset `network_magic` preserves the existing scope, so existing period floors, signed-slot records, and shared KES keys continue to apply. Adding or changing `network_magic` after shared records exist makes Bursa use a new empty scope for that profile identity. The affected profile starts without the previous period floor, signed-slot record, or shared keys, so Bursa cannot reuse those records. All replicas for the affected profile must use the same value.

```yaml
kes_agent:
  mode: sign
  service_socket: /run/bursa/kes-agent.sock
  control_socket: /run/bursa/kes-agent-control.sock
  profiles:
    - name: pool-a
      cold_vkey_file: /etc/bursa/pool-a-cold.vkey
      system_start: "2022-10-25T00:00:00Z"
      slots_per_kes_period: 129600
  store:
    type: postgres
    dsn_env: BURSA_KES_AGENT_STORE_DSN
    age_recipients:
       - age1pq1... # post-quantum hybrid recipient
    age_identity_file: /etc/bursa/kes-agent/age-identity.txt
    key_poll_interval: 10s
```

Provide the DSN through the named environment variable rather than embedding a password in the YAML file.

The following SQLite configuration keeps the guard and, when the age settings are present, the sealed KES key in one file on one host. Do not copy the file to start a second agent on another host.

```yaml
kes_agent:
  store:
    type: sqlite
    path: /var/lib/bursa/kes-agent/agent.db
    age_recipients:
       - age1pq1... # post-quantum hybrid recipient
    age_identity_file: /etc/bursa/kes-agent/age-identity.txt
```

Concurrent installs for the same SQLite file are serialized. One install succeeds; another fails unless it installs the same operational certificate. `drop-key` wipes the local installed and staged key records, removes the matching installed and staged records from the shared store, and removes queued key pushes. Store synchronization clears the key from replicas and prevents stale staged-key reporting; a restart does not reload the dropped key. Bursa wipes the local key even when shared-store deletion fails, returns an error, and allows `drop-key` to be retried after the store becomes reachable.

### Migrate socket permissions

Replace the former `kes_agent.socket_mode` key with both `kes_agent.service_socket_mode` and `kes_agent.control_socket_mode`. The old key is not valid. Keep the control socket at `0600`; widen only the service socket when the producer requires group access.

## Legacy API security

Configure the legacy API under the `api` YAML key.

| YAML key | Environment variable | Purpose | Default or requirement |
| --- | --- | --- | --- |
| `api.tls_cert_file` | `API_TLS_CERT_FILE` | Present the server TLS certificate from this file. | Set for a non-loopback listener. |
| `api.tls_key_file` | `API_TLS_KEY_FILE` | Present the server TLS private key from this file. | Set for a non-loopback listener. |
| `api.require_hybrid_tls` | `API_REQUIRE_HYBRID_TLS` | Restricts the API listener to the `X25519MLKEM768` TLS key exchange. | Defaults to `false`. Requires an API listen address and both TLS files; Bursa rejects missing listener material or address, plaintext, and classical-only clients. |
| `api.jwt_secret` | `API_JWT_SECRET` | Authenticate bearer tokens with an HS256 secret. | Use instead of `api.jwks_url`; provide at least 32 bytes. |
| `api.jwks_url` | `API_JWKS_URL` | Authenticate bearer tokens through a JWKS endpoint. | Use instead of `api.jwt_secret`; Bursa requires HTTPS except for loopback development. |
| `api.jwt_issuer` | `API_JWT_ISSUER` | Constrain the issuer that bearer tokens can contain. | Set to constrain the accepted issuer. |
| `api.jwt_audience` | `API_JWT_AUDIENCE` | Matches the required `aud` claim in bearer tokens. | Required when `api.jwt_secret` or `api.jwks_url` is configured. |
| `api.jwt_admin_subjects` | `API_JWT_ADMIN_SUBJECTS` | Defines the non-empty JWT subject allowlist for persisted wallet administration. | Whenever any wallet-storage backend is configured, include at least one non-empty subject. Bursa refuses startup when the list is empty or missing. |

A non-loopback legacy API listener must provide both readable TLS files and exactly one bearer trust source: `api.jwt_secret` or `api.jwks_url`. Bursa rejects startup unless it receives exactly one source. When an operator configures either trust source, `api.jwt_audience` is mandatory and every bearer token must carry the same value in its `aud` claim; Bursa rejects a missing or mismatched audience. An HS256 secret must contain at least 32 bytes. A JWKS URL must use HTTPS, while loopback development can use HTTP. API TLS requires TLS 1.3 or later. When `api.require_hybrid_tls` is `true`, Bursa requires both API TLS files and rejects classical-only clients during the TLS handshake.

For operators troubleshooting token rejection, the legacy API JWT v5.4.0 validator rejects any JWT segment containing carriage-return or line-feed characters, treats a `MapClaims` `exp` value of `0` as expired, and rejects an invalid `aud` claim type with `ErrInvalidType`. Expired-token diagnostics include how long ago the token expired.

The default API listener uses loopback. Bursa can keep loopback development in plaintext when operators omit TLS files, but Bursa requires TLS and bearer authentication for a non-loopback listener.

When any wallet-storage backend is configured, Bursa requires a valid bearer JWT whose subject appears in `api.jwt_admin_subjects` for `/api/wallet/list`, `/api/wallet/get`, `/api/wallet/update`, and `/api/wallet/delete`. If the requested wallet does not exist, `/api/wallet/get`, `/api/wallet/update`, and `/api/wallet/delete` return HTTP `404`; OpenAPI defines the structured response body as `api.ErrorResponse`.

```yaml
api:
  address: 0.0.0.0
  port: 8080
  tls_cert_file: /run/secrets/bursa-api-cert.pem
  tls_key_file: /run/secrets/bursa-api-key.pem
  jwks_url: https://identity.example.com/.well-known/jwks.json
  jwt_issuer: https://identity.example.com
  jwt_audience: bursa-api
```

Keep `api.jwt_secret` in an environment variable or deployment secret rather than in a committed YAML file.

## Signer transaction policies

Configure operation-aware transaction permissions below `signer.keys[].tx_policy`. The coarse `allow_certificates` and `allow_votes` settings remain available, but a non-empty `allowed_certificates` list takes precedence over `allow_certificates`. A non-empty `allowed_voter_kinds` or `allowed_drep_ids` list selects allowlist mode instead of `allow_votes`. Bursa denies the operation by default when no applicable allowlist or boolean permission is set.

```yaml
signer:
  keys:
    - hash: "0000000000000000000000000000000000000000000000000000000000"
      tx_policy:
        allow_certificates: false
        allowed_certificates:
          - stake_registration
        allow_votes: false
        allowed_voter_kinds:
          - drep_key
        allowed_drep_ids:
          - "hex-credential-id"
```

When `collateral_inputs` is non-empty, Bursa requires `total_collateral`. It evaluates the collateral forfeiture amount and any collateral return with the same configured fee, output, total-value, network, address, and native-asset or multi-asset constraints used for ordinary transaction value. Caller policy overrides narrow these checks for collateral effects as well.

The accepted `allowed_certificates` values are:

`stake_registration`, `stake_deregistration`, `stake_delegation`, `pool_registration`, `pool_retirement`, `genesis_key_delegation`, `move_instantaneous_rewards`, `registration`, `deregistration`, `vote_delegation`, `stake_vote_delegation`, `stake_registration_delegation`, `vote_registration_delegation`, `stake_vote_registration_delegation`, `auth_committee_hot`, `resign_committee_cold`, `drep_registration`, `drep_deregistration`, and `drep_update`.

The accepted `allowed_voter_kinds` values are:

`committee_hot_key`, `committee_hot_script`, `drep_key`, `drep_script`, and `staking_pool_key`.

Set `allowed_drep_ids` to hex credential IDs to restrict DRep voters to the listed credentials. A DRep ID list also denies voters without a DRep credential ID. Bursa accepts only the listed certificate and voter kinds. If Bursa cannot decode an operation kind or the details required by an active allowlist, it denies signing.

### Per-caller transaction restrictions

Use `signer.caller_policies` as a map from caller subject to key hash to subtractive transaction overrides:

```yaml
signer:
  caller_policies:
    "caller-subject":
      "0000000000000000000000000000000000000000000000000000000000":
        networks: ["mainnet"]
        allowed_outputs: ["addr1example"]
        max_output_ada: 100
        max_total_out_ada: 500
        max_fee_ada: 2
        allowed_certificates: ["stake_registration"]
        allowed_voter_kinds: ["drep_key"]
        allowed_drep_ids: ["hex-credential-id"]
        forbid_certificates: true
        forbid_mint: true
        forbid_withdrawals: true
        forbid_votes: true
        forbid_proposals: true
        forbid_treasury: true
```

Each key under `signer.caller_policies` identifies a caller subject. Each nested key identifies a key hash. The supported override fields are `networks`, `allowed_outputs`, `max_output_ada`, `max_total_out_ada`, `max_fee_ada`, `allowed_certificates`, `allowed_voter_kinds`, `allowed_drep_ids`, `forbid_certificates`, `forbid_mint`, `forbid_withdrawals`, `forbid_votes`, `forbid_proposals`, and `forbid_treasury`.

Bursa intersects each caller override with the key's base policy, so an override can only narrow authority and cannot grant a permission that the base policy denies. Unknown override fields and invalid key hashes prevent Bursa from constructing a valid policy.

### External policy hook

Set `signer.policy_hook_url` to enable an external policy check after the static policy approves a request. The environment variable `SIGNER_POLICY_HOOK_URL` overrides this setting. The URL must be an absolute `https://` URL with a non-empty hostname; Bursa rejects invalid values during startup. Bursa sends the operation summary as JSON by `POST` over HTTPS, verifies the server certificate with the system certificate trust store, and refuses redirects. Set `signer.policy_hook_timeout_ms` to configure the request timeout in milliseconds; `SIGNER_POLICY_HOOK_TIMEOUT_MS` overrides it. A value of `0` uses the five-second default. Bursa limits configured values to one day.

The JSON operation summary uses these fields:

When present, the hook receives `collateral_inputs`, `collateral_return`, and `total_collateral` alongside ordinary outputs and fee. `collateral_inputs` contains transaction inputs; `collateral_return` uses the output fields for its address, lovelace amount, and asset flag; and `total_collateral` is a string amount. The `TxInspection` API/OpenAPI contract exposes the same three fields as optional fields.

```json
{
  "type": "tx",
  "caller": "caller-subject",
  "key": "key-hash",
  "tx_id": "transaction-id",
  "fee": "1000000",
  "ttl": 12345,
  "outputs": [
    {
      "address": "addr1example",
      "lovelace": "5000000",
      "has_assets": true
    }
  ],
  "collateral_inputs": [
    { "tx_id": "collateral-transaction-id", "index": 0 }
  ],
  "collateral_return": {
    "address": "addr1collateralreturn",
    "lovelace": "2000000",
    "has_assets": false
  },
  "total_collateral": "3000000",
  "certificate_count": 1,
  "certificates": ["stake_registration"],
  "has_mint": false,
  "withdrawal_count": 1,
  "voting_procedure_count": 1,
  "voters": [
    { "kind": "drep_key", "drep_id": "hex-credential-id" }
  ],
  "proposal_procedure_count": 1,
  "has_treasury_donation": true,
  "treasury_donation": "1000000",
  "certificate_deposit_total": "2000000",
  "certificate_refund_total": "500000",
  "unresolved_certificate_deposits": 0,
  "unresolved_certificate_refunds": 0,
  "certificate_value_effects_complete": true,
  "proposal_deposit_total": "10000000",
  "voter_kinds": ["drep_key"],
  "drep_ids": ["hex-credential-id"]
}
```

Each `voters` entry contains `kind` and an optional `drep_id`. The summary also reports TTL, certificate, mint, withdrawal, governance, treasury-donation, and ledger value-effect details. The value-effect fields report certificate deposits and refunds, unresolved certificate effect counts, whether certificate value effects are complete, treasury donations, and proposal deposits.

The hook permits signing only when it returns HTTP `200` with the exact JSON decision `{"allow": true}` and no trailing response data. Transport errors, timeouts, redirects, non-`200` responses, unreadable or malformed JSON, incomplete operation summaries, and any `allow` value other than `true` deny signing. When `max_total_out_ada` is configured, Bursa includes treasury donations, certificate deposit and refund effects, and proposal deposits in the capped total-value evaluation. Bursa denies signing when a required value effect remains unresolved.

## Troubleshooting

- If Bursa reports that `module` is required, set `signer.backends[].module` to the `PKCS#11` module path.
- If Bursa reports that `token_label` or `slot` is required, provide at least one token selection field.
- If Bursa reports that `pin_env` is required or that its environment variable is empty, set `signer.backends[].pin_env` to the name of an environment variable and provide the user PIN through that variable.
- If Bursa reports an invalid key type, set each `signer.backends[].keys[].type` value to one of the supported values in the configuration reference.


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
