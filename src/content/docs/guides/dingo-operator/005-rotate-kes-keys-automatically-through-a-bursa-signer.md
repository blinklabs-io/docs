---
title: Rotate KES Keys Automatically Through a Bursa Signer
description: Run a block producer under dingo-operator that renews its own KES key and operational certificate with no manual step, while the pool's cold key stays in a Bursa signer outside the cluster.
---

With rotation mode `Auto`, dingo-operator renews a block producer's KES key when
it nears expiry, without anyone touching a key. A Bursa signer outside the
cluster holds the pool's cold key and issues the new operational certificate.
The cold key never enters the cluster, so this setup works on mainnet.

The signer issues a certificate only for a KES verification key that its caller
grant names. There are two ways to grant it:

- **A per-key entry** in `opcerts[].kes_vkeys`. Each rotation pauses until you
  add the new key to the signer's configuration and restart the signer.
- **A pinned KES agent** in `opcerts[].kes_agents`. The signer certifies any key
  that the pinned Bursa KES agent staged for the pool, so no one edits the
  signer between rotations.

This guide builds the second setup, which is fully automatic, and shows the
per-key entry where it applies. The per-key entry is also what the operator
falls back to, and what a rotation that stops names in its status message.

This page covers dingo-operator v0.7.1 (chart 0.11.1) and Bursa v0.28.0 or later,
 the first release with `kes_agents`. Use Bursa v0.33.0 or later for the verified
 mTLS identity, TLS file reload, CommonName authorization, and dynamic attestation
 behavior described in this guide.

## How the parts connect

| Part | Role | Configured with |
| --- | --- | --- |
| Bursa signer | Holds the cold key outside the cluster and issues the operational certificate. | `bursa signer` YAML: `signer.tls_cert_file`, `signer.client_ca_cert`, `signer.callers` |
| Bursa KES agent | Holds the KES key, stages each new key, and attests that it staged it. | `kes_agent` YAML: `control_client_spki_sha256` and the attested TLS listener |
| Bursa KES agent | Holds the KES key, stages each new key, and attests that it staged it. | `kes_agent` YAML: `control_client_spki_sha256` or `control_client_common_names` and the attested TLS listener |
| `DingoNode` | Names the signer, the agent and the client certificates the operator presents. | `spec.blockProducer.rotation.coldSigner` and `spec.blockProducer.signingAgent` |
| Keys Secret | Holds `vrf.skey` and the operational certificate. The operator rewrites the certificate at each rotation. | `spec.blockProducer.keys.secretRef` |
| Operator RBAC | Lets the operator read the Secrets above and update the keys Secret. | `rbac` values of the dingo-operator chart |

When rotation is due, the operator asks the agent to stage a new KES key, asks
the signer to issue a certificate for it at the pool's on-chain counter plus
one, has the agent install the certificate, writes the public certificate into
the keys Secret, and has the node load it in place. No KES private key is
created or stored by the operator.

## Requirements

- **A pool that has forged a block.** The operator needs the pool's on-chain
  certificate counter, which a pool that has never forged does not have. Deliver
  the first certificate by hand, as in
  [Deploy Block Producers with SOPS and Bursa](/guides/dingo-operator/002-deploy-with-sops-and-bursa/).
- **A KES agent that serves the pool.** Set up the agent, its attested TLS
  listener and the producer's signing client as in
  [Sign Through a Bursa KES Agent](/guides/dingo-operator/001-sign-through-a-kes-agent/).
  This guide adds the control role and the signer pin to it.
- **Dingo v0.94.0 or later**, set as `spec.image.tag`. dingo-operator refuses
  images older than v0.93.0 when `signingAgent` is set, and the agent profile
  this guide names (`CARDANO_SHELLEY_KES_AGENT_PROFILE`) needs v0.94.0. A
  Dingo that does not reload its credential files in place is rolled after the
  10 minute confirmation timeout instead.
- **`nodeToClient.enabled: true`.** Auto refuses to start without it, since the
  operator reads the on-chain counter through it.
- **A host for the signer outside the cluster** that the operator can reach over
  HTTPS, and a backend that holds the pool's cold key. This guide uses Vault
  Transit; the signer also supports PKCS#11, attested enclaves and a USB armory
  (see [Preview Pool with Bursa and a USB armory](/guides/bursa/013-preview-pool-armory/)).

## Deploy the signer

### Create the certificates

The operator connects to the signer with a TLS client certificate. The signer
verifies its chain against `signer.client_ca_cert` and derives the caller's
identity only from the TLS stack's verified leaf certificate: the first URI SAN,
else the first DNS SAN, else the CommonName. An unverified peer certificate never
maps to a caller and cannot satisfy a caller grant.

Set `signer.require_cn_only_subject: true` when the signer should use a
CommonName fallback only for a subject with exactly one non-empty CommonName and
no other subject attributes. URI SAN and DNS SAN identities keep their existing
precedence. The setting uses `SIGNER_REQUIRE_CN_ONLY_SUBJECT` and requires
`signer.client_ca_cert`.

Use a CA dedicated to this signer, which issues only the signer's server
certificate and its callers' client certificates. The signer accepts any
certificate from that CA whose subject matches a caller, so a shared issuer
lets any workload that can obtain such a certificate request opcerts. The
commands below use one CA for both certificates.

```sh
openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes \
  -keyout signer-ca.key -out signer-ca.crt -days 3650 \
  -subj "/CN=bursa signer CA"

openssl req -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes \
  -keyout server.key -out server.csr -subj "/CN=signer.example.internal"
printf 'subjectAltName=DNS:signer.example.internal\nextendedKeyUsage=serverAuth\n' > server.ext
openssl x509 -req -in server.csr -CA signer-ca.crt -CAkey signer-ca.key \
  -CAcreateserial -days 825 -extfile server.ext -out server.crt

openssl req -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes \
  -keyout client.key -out client.csr -subj "/CN=dingo-operator"
printf 'extendedKeyUsage=clientAuth\n' > client.ext
openssl x509 -req -in client.csr -CA signer-ca.crt -CAkey signer-ca.key \
  -CAcreateserial -days 825 -extfile client.ext -out client.crt
```

The server certificate must name the host in the `DingoNode`'s `endpoint`.
Keep `signer-ca.key` offline. The caller `subject` in the grant below is
`dingo-operator`, the client certificate's common name.

### Configure the signer

Take the pool's cold key hash in hex, 56 characters. It is the pool ID, and the
`DingoNode` repeats it as `coldKeyHash`. The signer's `keys` policy allows the
cold key `opcert` requests only, so a compromised caller cannot sign a
transaction with it.

```yaml
signer:
  listen_address: "<address the operator reaches>"
  listen_port: 8090
  tls_cert_file: "/etc/bursa/signer/tls/server.crt"
  tls_key_file: "/etc/bursa/signer/tls/server.key"
  client_ca_cert: "/etc/bursa/signer/tls/client-ca.crt"
  require_client_cert: true             # env: SIGNER_REQUIRE_CLIENT_CERT
  require_cn_only_subject: true         # env: SIGNER_REQUIRE_CN_ONLY_SUBJECT
  watermark:
    type: "file"
    path: "/var/lib/bursa/signer/watermark.sqlite"
    mode: "enforce"
  backends:
    - name: "vault-prod"
      type: "vault"
      address: "https://vault.example.internal:8200"
      transit_mount: "transit"
      token_env: "VAULT_TOKEN"
      keys:
        - name: "pool-cold"
          type: "pool"
  keys:
    - hash: "<pool id hex>"
      backend: "vault-prod"
      allowed_requests: ["opcert"]
  callers:
    - subject: "dingo-operator"
      keys: ["<pool id hex>"]
      opcerts:
        - key: "<pool id hex>"
          kes_agents:
            - spki_sha256: "<agent server_spki_sha256>"   # see "Remove the per-key grant"
```

- **Mutual TLS.** `tls_cert_file` and `tls_key_file` are the signer's server
  certificate and key (`server.crt` and `server.key`). `client_ca_cert` is the
  CA that issued the client certificates; copy `signer-ca.crt` to the path it
  names. The signer refuses to start with `client_ca_cert` set but no server
  certificate and key. `require_client_cert: true` makes a verified client
  certificate mandatory on every connection. The signer derives its caller
  identity from the verified leaf certificate, never from an unverified peer
  certificate.
- **CommonName subjects.** `require_cn_only_subject: true` applies only to the
  CommonName fallback. It requires exactly one non-empty CommonName and no other
  subject attributes; the example client certificate meets this requirement.
- **Certificate rotation.** Bursa checks the signer certificate, key and client
  CA files for changes before each new TLS handshake. New handshakes use complete
  replacement files without a signer restart, while established connections stay
  open. TLS 1.3 and HTTP/2 behavior remains unchanged. A failed replacement
  leaves the last known good certificate, key or CA pool in use. The signer skips
  complete non-certificate PEM blocks in `client_ca_cert`, but rejects incomplete
  PEM blocks and certificates that it cannot parse, so it never loads a partial CA
  bundle. Publish complete files atomically. See the [Bursa configuration
  reference](/guides/bursa/009-configuration-reference/) for the complete reload
  and CA parsing rules.
- **Listen address.** A non-loopback address requires TLS, or the signer
  refuses to start. Listen only on the address the operator reaches, not
  `0.0.0.0`.
- **Watermark.** The signer keeps its own counter records for the cold key in
  the watermark store, and in `enforce` mode refuses a chain counter below its
  floor or above the last counter it issued. Create the directory first, owned
  by the user the signer runs as; the signer does not create it. For several
  signer replicas, use the shared `postgres` store described in the
  [signer runbook](https://github.com/blinklabs-io/bursa/blob/main/docs/signer/runbook.md#7-anti-double-sign-watermark).
- **Backend.** Another backend replaces `vault-prod` in `backends` and in the
  `keys[].backend` name. See the [signer runbook](https://github.com/blinklabs-io/bursa/blob/main/docs/signer/runbook.md#5-custody-backends).

Start it with `bursa signer --config signer.yaml`, with `VAULT_TOKEN` in its
environment. Check that it is ready with the operator's client certificate;
`/readyz` needs one:

```sh
curl -s --cacert signer-ca.crt --cert client.crt --key client.key \
  https://signer.example.internal:8090/readyz
```

A request without a client certificate is refused at the TLS handshake.

## Grant the caller

Bursa never issues an operational certificate without an explicit grant. The
caller must list the cold key in `keys`, and list the same key under
`opcerts[].key` with `kes_vkeys`, `kes_agents`, or both. Without a matching entry
the signer refuses the request with HTTP 403 `caller is not authorized for this
opcert`. See the
[opcert signer policy](/guides/bursa/009-configuration-reference/#operational-certificate-signer-policy).

### The per-KES-key entry

`kes_vkeys` lists each KES verification key the caller may certify, as 64 hex
characters. Compute the entry for a key you hold with:

```sh
jq -r .cborHex kes.vkey | cut -c5-
```

When the grant refuses a new key, the `OpCertIssued` condition message names the
key in hex, as described under
[When a rotation stalls](#when-a-rotation-stalls). Add that hex to `kes_vkeys`
and restart the signer, which reads its configuration only at start. The
operator offers the same key again on its next retry, within 10 minutes, and
gets the certificate. Without a signing agent, the operator generates the key
itself and keeps it as `kes.pending.skey` in the keys Secret until the signer
certifies it; the pending key triggers no rollout.

An entry like this is a manual step per rotation. The next section removes it.

## Remove the per-key grant

Pin the agent that stages the keys. The agent signs each staged key together
with its profile and the pool's cold key hash, using its TLS server key. The
The agent signs each staged key together with its profile and the pool's cold key
hash. Without a dedicated staged-key attestation key, it uses the active KES-agent
TLS private key, and the signer identifies it by the current
`server_spki_sha256`. The operator sends that attestation with the opcert request,
and the signer certifies the key when the agent is pinned for the cold key. A TLS
private-key rotation changes the attestation identity, so update
`kes_agents[].spki_sha256` to the current server SPKI before accepting an
attestation from the new key. Renewing the certificate on the same private key
does not change the SPKI pin.

With a dedicated `staged_key_attestation_key_file`, the agent signs attestations
with its ML-DSA-65 identity instead. The signer must pin the
`attestation_spki_sha256` value from `gen-staged-key`; TLS certificate and private
key rotation does not change this dedicated identity. Repin the signer only when
the dedicated ML-DSA-65 key changes. See the [Bursa command
guide](/guides/bursa/003-commands/#kes-agent) for the attestation output and the
[Bursa configuration reference](/guides/bursa/009-configuration-reference/)
for the complete identity and reload rules.

### Pin the agent in the signer

The pin is the SHA-256 of the agent's server key, 64 hex characters. The agent
For the default TLS-key identity, the pin is the SHA-256 of the agent's current
server key, 64 hex characters. The agent logs it as `server_spki_sha256`. Compute
it from the agent's server certificate:
- `AgentGenStagedKeyFailed`, `AgentInstallFailed`, `AgentInfoFailed` | The agent refused or did not answer a control command. Check that the control certificate's pin is in `control_client_spki_sha256` or its exact CommonName is in `control_client_common_names` for the profile, and check the agent's TLS settings. |

```sh
openssl x509 -in tls.crt -pubkey -noout \
  | openssl pkey -pubin -outform der \
  | sha256sum
```

Replace the opcert entry in the caller:

```yaml
  callers:
    - subject: "dingo-operator"
      keys: ["<pool id hex>"]
      opcerts:
        - key: "<pool id hex>"
          kes_agents:
            - spki_sha256: "<agent server_spki_sha256>"
              profile: "pool-a"   # optional: only this agent profile
```

The signer refuses to start with a pin that is not 64 hex characters, a
duplicate pin for one cold key, or an opcert entry with neither `kes_vkeys` nor
`kes_agents`. With
several agent replicas, pin each replica's key unless they share a certificate.
You can keep `kes_vkeys` beside `kes_agents`: a request without an attestation
is decided by `kes_vkeys`, and an attestation that is present but invalid is
refused even for a listed key.

An attestation proves which agent staged the key, not that the caller may use
the cold key. The caller's `keys` list still decides that.

The agent only attests when it runs in `sign` mode with an attested TLS
listener. In `serve-key` mode, or with `attested_plaintext`, it returns none and
rotation falls back to `kes_vkeys`.

### Admit the operator to the agent's control role

The operator drives the agent with the control role on the same address as
signing. The agent admits only a client whose certificate key is pinned in
The agent admits only a client whose CA-verified certificate matches an SPKI pin
in `control_client_spki_sha256` or an exact CommonName in
`control_client_common_names` on the pool's profile. Control permission does not
grant signing permission, so this is a separate role and certificate from the
producer's. The separate `sign_client_spki_sha256` and
`sign_client_common_names` lists grant the sign role. A role can contain both
SPKI pins and CommonNames.

Issue a client certificate from the CA in the agent's `attested_client_ca_file`,
compute its pin as above, and add it to the profile:

```yaml
kes_agent:
  profiles:
    - name: pool-a
      # ...
      control_client_spki_sha256:
         - "<hex sha256 of the operator's control certificate SPKI>"
       # Alternative to an SPKI pin; use the exact CommonName from a CA-verified
       # client certificate. The subject must contain only this non-empty name.
       # control_client_common_names:
       #   - "dingo-operator-control"
```

The remote role lists need the TLS listener with client certificate
verification. The agent matches CommonNames exactly after trimming surrounding
spaces, and it rejects empty names. The client certificate must contain exactly
one non-empty CommonName and no other subject attributes; SAN values do not
satisfy a CommonName entry. A control list never grants signing, and a sign list
never grants control. The agent refuses to start with either list when
`attested_listen_address` or `attested_client_ca_file` is unset or
`attested_plaintext` is set. The KES-agent CA parser requires every PEM block to
be a complete, parseable certificate and keeps the previous CA pool when a
replacement fails. See the [Bursa configuration
reference](/guides/bursa/009-configuration-reference/) for the complete
CommonName, CA parsing and reload rules.

## Configure the DingoNode

Create the Secrets in the `DingoNode`'s namespace. This guide uses `cardano`:

```sh
kubectl -n cardano create secret generic bursa-signer-mtls \
  --from-file=tls.crt=client.crt --from-file=tls.key=client.key \
  --from-file=ca.crt=signer-ca.crt
kubectl -n cardano create secret tls kes-agent-control \
  --cert=control.crt --key=control.key
```

`bursa-signer-mtls` is the operator's client certificate for the signer, with the
signer's CA as `ca.crt`. `kes-agent-control` is the control certificate pinned
above. The producer's own `kes-agent-client` Secret and the keys Secret
(`vrf.skey` and the current certificate, without `kes.skey`) are as in
[Sign Through a Bursa KES Agent](/guides/dingo-operator/001-sign-through-a-kes-agent/#configure-the-dingonode).

```yaml
apiVersion: dingo.blinklabs.io/v1alpha1
kind: DingoNode
metadata:
  name: producer
  namespace: cardano
spec:
  role: blockProducer
  network: preview
  image:
    tag: "0.94.2"
  environment:
    CARDANO_SHELLEY_KES_AGENT_PROFILE: pool-a
  topology:
    relayRefs: [relay]
  blockProducer:
    poolId: <pool id hex>
    keys:
      secretRef: producer-pool-keys
    nodeToClient:
      enabled: true
    rotation:
      mode: Auto
      renewBeforePeriods: 8
      reloadInPlace: true
      coldSigner:
        type: bursa
        endpoint: https://signer.example.internal:8090
        mtlsSecretRef: bursa-signer-mtls
        coldKeyHash: <pool id hex>
    signingAgent:
      address: kes-agent.signing.svc:7000
      serverSpkiSha256: <agent server_spki_sha256>
      clientCertSecretRef: kes-agent-client
      controlClientCertSecretRef: kes-agent-control
      controlProfile: pool-a
```

- `coldSigner.type` defaults to `bursa`. `endpoint` must be an `https` URL, and
  `mtlsSecretRef` is required under `Auto`.
- `coldKeyHash` is the hex blake2b-224 hash of the cold verification key. It
  must equal the pool ID in hex, even when `poolId` is bech32.
- `coldSigner.profile` names the signer profile that holds the cold key. It is
  needed only when the signer holds the same key in several profiles.
- `controlClientCertSecretRef` needs TLS, `serverSpkiSha256` and
  `reloadInPlace`. The operator reads it and never mounts it into the node.
  `controlProfile` may be omitted when the agent has one profile.
- `renewBeforePeriods` is how many KES periods before expiry the operator
  rotates. Keep it below the KES window.
- `nodeToClient.enabled` lets the operator read the on-chain counter. The
  NetworkPolicy the operator renders admits the node-to-client port only from
  pods labelled `dingo.blinklabs.io/node-to-client=allowed`, and from another
  namespace only when that namespace carries the label too. The metrics port,
  which the operator reads for the KES period, needs
  `dingo.blinklabs.io/metrics=allowed` the same way. The chart
  labels the operator pod with both. Label the operator's namespace yourself:

  ```sh
  kubectl label namespace dingo-operator \
    dingo.blinklabs.io/node-to-client=allowed dingo.blinklabs.io/metrics=allowed
  ```

Under `Auto`, the operator writes each new certificate to the keys Secret. Do
not re-apply that Secret from Helm or GitOps after creating it, and do not let a
pruning source delete it: that would restore or lose the certificate. Annotate
it so it is kept, for example `helm.sh/resource-policy: keep` for Helm or
`kustomize.toolkit.fluxcd.io/prune: disabled` for Flux.

If the operator restarts, it forgets the attestation it held for a staged key,
since the agent's `info` does not report it. The agent then stages a new key,
and the signer certifies that one.

## Grant the operator access

The operator reads each Secret above with an uncached `get`, and writes the
certificate to the keys Secret. The chart grants this with a Role per
namespace. Because a signing agent keeps the KES key, the operator writes only
the certificate, never `kes.skey`.

```sh
helm upgrade --install dingo-operator \
  oci://ghcr.io/blinklabs-io/helm-charts/charts/dingo-operator \
  --namespace dingo-operator --create-namespace --version 0.11.1 \
  --set 'rbac.keySecretsNamespaces={cardano}' \
  --set rbac.keySecretsUpdate=true \
  --set 'rbac.keySecretNames={producer-pool-keys}' \
  --set 'rbac.readSecretNames={kes-agent-client,kes-agent-control,bursa-signer-mtls}'
```

| Value | Set it to |
| --- | --- |
| `rbac.keySecretsNamespaces` | Every namespace that holds a block-producer `DingoNode`. Empty grants access only in the release namespace. |
| `rbac.keySecretsUpdate` | `true`, so the operator may `update` the Secrets in `rbac.keySecretNames`. |
| `rbac.keySecretNames` | The `keys.secretRef` of each `Auto` node. Rendering fails when this is empty and `keySecretsUpdate` is `true`. A Secret not listed fails rotation with `SecretUpdateFailed`. |
| `rbac.readSecretNames` | Optional hardening. It limits `get` to the names listed plus `keySecretNames`. List every Secret the operator reads: the `clientCertSecretRef`, the `controlClientCertSecretRef` and the Bursa `mtlsSecretRef`. A Secret not listed is refused at its first read. |

`rbac.watchKeySecrets` applies a delivered key bundle at once instead of on the
periodic reconcile, up to two minutes later. It grants `list` and `watch` on
every Secret in those namespaces and cannot be combined with
`rbac.readSecretNames`. Auto rotation does not need it.

## Watch a rotation

```sh
kubectl -n cardano get dingonode producer -w
```

`REMAINING-KES` counts down as the node advances through KES periods, `OPCERT`
shows the certificate counter the operator last accepted, and `KEYS` is the
`KeysValid` condition. A rotation runs in this order:

1. The `RotationDue` condition becomes `True` with reason `KESExpiringSoon`,
   once `REMAINING-KES` is `renewBeforePeriods` or less.
2. The operator asks the agent to stage a key, asks the signer for a
   certificate, has the agent install it, and writes the certificate into the
   keys Secret. It records a Normal event with reason `OpCertIssued` and sets
   the `OpCertIssued` condition to `True` with the new counter and start period.
3. The node takes the new certificate from the agent without a restart. The
   rotation completes when the node reports the new counter as
   `status.opcert.loadedCounter`. If it does not within 10 minutes, the
   operator rolls the pod.
4. `OPCERT` shows the new counter, `REMAINING-KES` rises, and `RotationDue`
   returns to `False`.

Read the conditions, the events and the counters with:

```sh
kubectl -n cardano get dingonode producer \
  -o jsonpath='{range .status.conditions[*]}{.type} {.status} {.reason}: {.message}{"\n"}{end}'
kubectl -n cardano events --for dingonode/producer
kubectl -n cardano get dingonode producer \
  -o jsonpath='{.status.kes.remainingPeriods} {.status.opcert.onChainCounter} {.status.opcert.onDiskCounter} {.status.opcert.loadedCounter}{"\n"}'
```

`onChainCounter` is the highest counter the chain has accepted for the pool,
`onDiskCounter` the one the operator last accepted, and `loadedCounter` the one
the node reports using. After a rotation, `onDiskCounter` and `loadedCounter`
are both the new counter. The status omits a counter of 0.

Under `Auto`, the operator also asks the agent for its key state about once a
minute, and issues a key for a profile that holds none once the on-chain counter
is known. An agent that keeps keys in memory only needs this after a restart.

## When a rotation stalls

A rotation the operator cannot complete sets `OpCertIssued` to `False` with a
reason and records a Warning event with the same reason. It does not set
`Degraded`: the node keeps forging on its current key. The operator retries a
failed attempt after 10 minutes, kept in its memory, so restarting the operator
ends the wait.

| Reason | Meaning and what to do |
| --- | --- |
| `OnChainCounterUnknown` | No fresh on-chain counter for this pool. Check `nodeToClient.enabled`, that the node is running, and the `OnChainCounterAvailable` condition. |
| `KESPeriodUnknown` | The operator has not read the node's KES period yet. It clears once the node is scraped. |
| `RenewWindowTooLong` | `renewBeforePeriods` is not below the KES window. Lower it. |
| `KeysSecretUnavailable` | The operator cannot read the keys Secret. Check that it exists. |
| `ControlCertUnavailable`, `ControlCertInvalid` | The operator cannot read or use `controlClientCertSecretRef`. Check the Secret and `rbac.readSecretNames`. |
| `AgentGenStagedKeyFailed`, `AgentInstallFailed`, `AgentInfoFailed` | The agent refused or did not answer a control command. Check that the control certificate's pin is in `control_client_spki_sha256` for the profile, and the agent's TLS settings. |
| `AgentServesUnexpectedOpCert` | The agent serves a certificate that does not match the node's counter and the chain. The message names the counters. |
| `ColdSignerUnavailable` | The operator could not set up the signer client. It could not read `mtlsSecretRef` (check `rbac.readSecretNames`), the Secret lacks `tls.crt` or `tls.key`, or the client configuration was rejected. The message says which. |
| `IssueFailed` | The signer refused or did not answer. The message names the cause; see below. |
| `KeysSecretInvalid` | The keys Secret holds no opcert, or one the operator cannot parse. The message names the problem. |
| `IssuedBundleRejected` | The bundle the operator issued failed its own validation, so it was not written. The message names the check. |
| `StatusUpdateFailed` | The operator could not record the new certificate's counter in the DingoNode's status before changing the agent. It retries. |
| `SecretUpdateFailed` | The operator may not write the keys Secret, or the Secret changed during the write. Check `rbac.keySecretsUpdate` and `rbac.keySecretNames`. |

The table lists the common reasons and is not exhaustive: the message of any
other reason names the cause.

When the signer's grant refuses a key, `IssueFailed` carries the message
`sign opcert for KES verification key <hex>: ...`, which names the key:

```sh
kubectl -n cardano get dingonode producer \
  -o jsonpath='{.status.conditions[?(@.type=="OpCertIssued")].message}'
```

- If the agent is not pinned, the signer refuses with HTTP 403. Add the agent's
  `spki_sha256` under `kes_agents`, or add the named key to `kes_vkeys`.
- A grant that lists only `kes_vkeys` refuses an attested request. The operator
  offers the same key again in that attempt without the attestation, which
  that grant accepts. If both are refused, the message keeps the reason the
  attestation was refused and names the key to grant.
- A client certificate whose subject is not a caller gets HTTP 403, and so does
  a KES key the caller is not granted.

The operator also refuses to rotate when the keys Secret's bundle fails
validation, which it reports as `KeysValid` `False` with reason `OpCertRejected`.
The running node is not affected, but it keeps ageing toward KES expiry, so act
before `REMAINING-KES` reaches zero.
