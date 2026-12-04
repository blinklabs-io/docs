---
title: Run Redundant Block Producers with a KES Agent
description: SPO Guide for Dingo Pools - Run two or more Dingo block producers for one pool, all forging, with a Bursa KES agent that signs only the first header for each slot.
---

This guide runs two or more Dingo block producers for the same pool at the same
time. Every producer forges, so the pool keeps making blocks while one of them
is stopped, restarting, upgrading or stuck.

None of the producers holds the KES signing key. A Bursa KES agent holds it and
signs block headers for them. The agent signs the first header it receives for a
slot and refuses any other header for that slot, so the pool never signs two
different blocks for one slot, even when every producer is a slot leader at
once.

The guide covers Dingo v0.94.2 and Bursa v0.29.0, run with `systemd` on Linux.

⚠️ Check the [Recommended Network Compatibility](/guides/dingo/spo-guides/000-spo-guide/) table before you run a Dingo block producer on a network.

<br>

***

## How it fits together

| Part | Holds | Does |
| --- | --- | --- |
| KES agent host | The Bursa KES agent, with the KES signing key in memory | Signs one header per slot, over mutual TLS |
| Producer A, producer B, … | `vrf.skey` and the operational certificate (`node.cert`) | Forge blocks and send each header to the agent to sign |
| Your cold environment | The cold key (`node.skey`) and its counter | Issues the operational certificate for the agent's KES key |

The agent can run on one of the producers or on a host of its own. A producer
on the same host signs over the local network stack in a few milliseconds. A
producer on another host waits one network round trip for each signature.

### What this protects against, and what it does not

- ✅ A producer stops, restarts, is upgraded or stalls: the other producers keep
  forging.
- ✅ Two producers lead the same slot: one block reaches the chain.
- ⛔ The agent host goes down: no producer can sign until it is back. The agent
  is a single point of failure for signing.
- ⛔ The agent restarts: the KES key is gone. The agent keeps the key in memory
  only, so every restart needs a new KES key and a new operational certificate
  (see [If the agent restarts](#if-the-agent-restarts)).

### What a contested slot looks like

Every producer of the pool leads the same slots, so at each leader slot every
producer builds a block and asks the agent to sign its header. What happens
next depends on whether the blocks are the same:

- **The same block.** Producers that are in sync with each other usually build
  the same block: the same parent and the same transactions, so the same
  header. The agent signs a header it has already signed for that slot again,
  so every producer gets a signature, logs `block produced successfully`, and
  sends the same block to its peers. Peers see one block.
- **Different blocks**, for example when the producers' mempools differ. The
  agent signs the first header and refuses the others with
  `a different header was already signed for this slot`. A producer whose
  header was refused does not retry, logs the refusal at `ERROR` as
  `forge check failed`, adds one to
  `cardano_node_metrics_Forge_could_not_forge_int` and
  `dingo_kes_agent_sign_failure_total`, and carries on with later slots. Its
  block is never sent to peers.

Both are expected. If you alert on `could_not_forge`, expect an occasional
count on one producer at a leader slot that the pool still filled.

<br>

***

## Requirements

- A registered pool and two or more Dingo producers that are fully synced, each
  set up as in [Dingo Node Setup](/guides/dingo/spo-guides/001-dingo-node-setup/).
  Every producer needs Dingo v0.94.0 or later. This guide was tested with
  v0.94.2.
- A host for the KES agent. Bursa ships Linux builds for `amd64` and `arm64`.
- A private network between the producers and the agent host. Keep the round
  trip well under a second: Dingo bounds each signature with
  `shelleyKesAgentSignTimeout`, which must be less than `1s`. This guide uses
  `900ms`.
- Clocks synchronised with NTP on every host. The agent refuses a header for a
  slot more than 5 seconds ahead of its own clock.
- `openssl`, `jq` and `cardano-cli`.

<br>

***

## Step 1 - Install Bursa on the agent host

⚠️ On the KES agent host.

```
mkdir -p $HOME/kes-agent/bin && cd $HOME/kes-agent/bin
wget https://github.com/blinklabs-io/bursa/releases/download/v0.29.0/bursa-v0.29.0-linux-amd64.tar.gz
sha256sum bursa-v0.29.0-linux-amd64.tar.gz
tar -xzf bursa-v0.29.0-linux-amd64.tar.gz && rm bursa-v0.29.0-linux-amd64.tar.gz
./bursa --help
```

Compare the `sha256sum` output with the digest shown for the file on the
[release page](https://github.com/blinklabs-io/bursa/releases/tag/v0.29.0).
On an ARM64 host, use `bursa-v0.29.0-linux-arm64.tar.gz`.

<br>

***

## Step 2 - Create the certificates

The agent and the producers authenticate each other with TLS 1.3
certificates. The agent admits a producer only when its client certificate
chains to the agent's client CA **and** the SHA-256 digest of its public key is
listed for the pool. Each producer, in turn, accepts the agent only when the
digest of the agent's public key matches the pin it is configured with.

### Step 2.1 - Create a CA and the agent's server certificate

⚠️ On the KES agent host. Replace `AGENT_IP` with the address the producers
use to reach the agent.

```
umask 077
B=$HOME/kes-agent/pool
mkdir -p $B/pki $B/tls $B/state && cd $B/pki

openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out ca.key
openssl req -x509 -new -key ca.key -sha256 -days 3650 \
  -subj "/CN=KES agent CA" \
  -addext "basicConstraints=critical,CA:TRUE" \
  -addext "keyUsage=critical,keyCertSign,cRLSign" -out ca.crt

openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out $B/tls/tls.key
openssl req -new -key $B/tls/tls.key -subj "/CN=KES agent" -out server.csr
printf "subjectAltName=IP:AGENT_IP\nextendedKeyUsage=serverAuth\nkeyUsage=critical,digitalSignature\nbasicConstraints=critical,CA:FALSE\n" > server.ext
openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial \
  -days 825 -sha256 -extfile server.ext -out $B/tls/tls.crt

printf "extendedKeyUsage=clientAuth\nkeyUsage=critical,digitalSignature\nbasicConstraints=critical,CA:FALSE\n" > client.ext
cp ca.crt $B/tls/client-ca.crt
chmod 0644 ca.crt $B/tls/tls.crt $B/tls/client-ca.crt
```

Keep `ca.key` on the agent host, readable only by you. It issues every
producer's client certificate.

### Step 2.2 - Create a client certificate for each producer

Generate each producer's key **on that producer**, so the key never leaves it.
Only the certificate request travels to the agent host.

⚠️ On each block producer.

```
umask 077
mkdir -p $DINGO_HOME/kes-agent-client && cd $DINGO_HOME/kes-agent-client
openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out client.key
openssl req -new -key client.key -subj "/CN=producer-a" -out client.csr
```

Use a different `CN` for each producer. Copy `client.csr` to the agent host as
`producer-a.csr`.

⚠️ On the KES agent host, for each producer:

```
cd $HOME/kes-agent/pool/pki
openssl x509 -req -in producer-a.csr -CA ca.crt -CAkey ca.key -CAserial ca.srl \
  -days 825 -sha256 -extfile client.ext -out producer-a.crt
openssl verify -CAfile ca.crt producer-a.crt
```

Copy `producer-a.crt` back to the producer as
`$DINGO_HOME/kes-agent-client/client.crt`, then delete `client.csr` there.

A producer on the agent host gets its client certificate the same way.

### Step 2.3 - Compute the pins

A pin is the SHA-256 digest of a certificate's public key. Compute one for the
agent's server certificate and one for each producer's client certificate:

```
pin() { openssl x509 -in "$1" -pubkey -noout | openssl pkey -pubin -outform der | sha256sum | cut -d' ' -f1; }
pin $HOME/kes-agent/pool/tls/tls.crt          # the agent's server pin
pin $HOME/kes-agent/pool/pki/producer-a.crt   # producer A's client pin
pin $HOME/kes-agent/pool/pki/producer-b.crt   # producer B's client pin
```

<br>

***

## Step 3 - Configure the agent

The agent needs your pool's cold **verification** key in hex. You can read it
from `node.vkey`, or from any operational certificate the pool has used, which
embeds it. Neither is secret. Check that it hashes to your pool ID:

```
jq -r .cborHex node.vkey | cut -c5-
cardano-cli conway stake-pool id --cold-verification-key-file node.vkey --output-hex
```

Then pick the profile values for your network:

| Network | `system_start` | `network_magic` | `shelley_start_slot` | `shelley_start_time` |
| --- | --- | --- | --- | --- |
| mainnet | `2017-09-23T21:44:51Z` | `764824073` | `4492800` | `2020-07-29T21:44:51Z` |
| preprod | `2022-06-01T00:00:00Z` | `1` | `86400` | `2022-06-21T00:00:00Z` |
| preview | `2022-10-25T00:00:00Z` | `2` | leave unset | leave unset |

All three use `slots_per_kes_period: 129600` and `max_kes_evolutions: 62`.

⚠️ On the KES agent host. Replace `AGENT_IP`, the cold key, the network values
and the pins. `id -u` gives the user ID used in the socket paths.

```
B=$HOME/kes-agent/pool
cat > $B/config.yaml <<EOF
kes_agent:
  mode: sign
  service_socket: /run/user/$(id -u)/bursa-kes-agent/service.sock
  control_socket: /run/user/$(id -u)/bursa-kes-agent/control.sock
  attested_listen_address: "AGENT_IP:7000"
  attested_tls_cert_file: $B/tls/tls.crt
  attested_tls_key_file: $B/tls/tls.key
  attested_client_ca_file: $B/tls/client-ca.crt
  attestation_provider: none
  profiles:
    - name: pool
      cold_vkey_hex: "<your cold verification key, 64 hex characters>"
      system_start: "2022-10-25T00:00:00Z"
      network_magic: 2
      slots_per_kes_period: 129600
      max_kes_evolutions: 62
      guard_file: $B/state/pool.guard
      sign_client_spki_sha256:
        - "<producer A's client pin>"
        - "<producer B's client pin>"
metrics:
  address: 127.0.0.1
  port: 18091
logging:
  level: info
EOF
chmod 0600 $B/config.yaml
```

- `profiles[].name` is the name the producers ask for. This guide uses `pool`.
- `guard_file` keeps the highest KES period the agent has authorised and the
  slots it has signed, so a restarted agent never goes back to an older period
  or signs a slot again. It does not keep the key.
- Leave `control_client_spki_sha256` unset, so key management stays on the
  agent host's local control socket.

See the [Bursa configuration reference](/guides/bursa/009-configuration-reference/#kes_agent)
for every setting.

<br>

***

## Step 4 - Run the agent as a service

⚠️ On the KES agent host. The agent runs as your user, so let your user
services run without a login session first:

```
sudo loginctl enable-linger $USER
mkdir -p $HOME/.config/systemd/user
cat > $HOME/.config/systemd/user/bursa-kes-agent.service <<'EOF'
[Unit]
Description=Bursa KES agent (sign mode, first header per slot)
After=network-online.target

[Service]
ExecStart=%h/kes-agent/bin/bursa kes-agent --config %h/kes-agent/pool/config.yaml
RuntimeDirectory=bursa-kes-agent
RuntimeDirectoryMode=0700
Restart=on-failure
RestartSec=5
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ProtectHome=read-only
ReadWritePaths=%h/kes-agent/pool/state
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
MemoryMax=128M
UMask=0077

[Install]
WantedBy=default.target
EOF
systemctl --user daemon-reload
systemctl --user enable --now bursa-kes-agent
```

Check it:

```
journalctl --user -u bursa-kes-agent -n 20 --no-pager
$HOME/kes-agent/bin/bursa kes-agent ready --config $HOME/kes-agent/pool/config.yaml && echo ready
```

On the first start, the agent warns that the guard file is missing, which is
expected. It also logs `server_spki_sha256`. That value must equal the agent's
server pin from Step 2.3.

Then confirm the agent's clock and network values:

```
$HOME/kes-agent/bin/bursa kes-agent control --config $HOME/kes-agent/pool/config.yaml \
  --profile pool info | jq .info
```

`current_period` must equal the current slot divided by `129600`, rounded down.
If it does not, the network values in Step 3 are wrong. `has_active_key` is
`false` until Step 5.

From each producer, check that the agent is reachable on `AGENT_IP:7000`. A
TLS connection without a client certificate must be refused; the agent logs it
as `refusing unauthenticated KES peer`.

<br>

***

## Step 5 - Give the agent a KES key

The agent creates the KES key itself and never releases it. You certify it
with your cold key.

### Step 5.1 - Stage a key

⚠️ On the KES agent host. Work in a new, empty directory each time:
`--out` refuses to overwrite a file.

```
mkdir -p $HOME/kes-agent/pool/rotations/$(date -u +%Y%m%d) && cd $_
$HOME/kes-agent/bin/bursa kes-agent control --config $HOME/kes-agent/pool/config.yaml \
  --profile pool gen-staged-key --out kes.vkey
```

The reply shows `staged_kes_vkey`, and `kes.vkey` holds the same key. Do not
restart the agent until Step 5.3: the staged key exists only in its memory.

### Step 5.2 - Issue the operational certificate

Copy `kes.vkey` to your cold environment. Use the KES period from the agent's
`current_period`.

The counter must be one above the counter of the last certificate the pool
forged a block with. `cardano-cli` reads it from `node.counter`, so check what
that file holds first:

```
jq -r .description node.counter
```

⚠️ On your air-gapped machine.

```
cardano-cli conway node issue-op-cert \
  --kes-verification-key-file kes.vkey \
  --cold-signing-key-file node.skey \
  --operational-certificate-issue-counter-file node.counter \
  --kes-period <current_period> \
  --out-file node.cert
```

Copy `node.cert` back to the agent host, into the same directory.

### Step 5.3 - Install it

⚠️ On the KES agent host.

```
A="$HOME/kes-agent/bin/bursa kes-agent control --config $HOME/kes-agent/pool/config.yaml --profile pool"
$A install-key --opcert node.cert | jq .info
[ "$($A info | jq -r .info.active_opcert)" = "$(jq -r .cborHex node.cert)" ] && echo "agent serves node.cert"
```

`has_active_key` is now `true`, and `active_issue_number` is the new counter.

Copy `node.cert` to every producer.

<br>

***

## Step 6 - Point each producer at the agent

⚠️ On each block producer, in a gap between leader slots (see
[Check Block Schedule](/guides/dingo/spo-guides/011-check-block-schedule/)).

In `/etc/dingo/dingo.yaml`, remove `shelleyKesKey`, set the new certificate,
and add the agent:

```
blockProducer: true
shelleyVrfKey: "/home/YOUR_USER/vrf.skey"
shelleyOperationalCertificate: "/home/YOUR_USER/node.cert"
shelleyKesAgentAddress: "AGENT_IP:7000"
shelleyKesAgentProfile: "pool"
shelleyKesAgentServerSpkiSha256: "<the agent's server pin>"
shelleyKesAgentClientCertFile: "/home/YOUR_USER/kes-agent-client/client.crt"
shelleyKesAgentClientKeyFile: "/home/YOUR_USER/kes-agent-client/client.key"
shelleyKesAgentSignTimeout: 900ms
```

Dingo refuses to start with both `shelleyKesKey` and an agent address. Move the
old `kes.skey` off the producer: from now on, no producer of this pool may hold
a local KES key. See the
[Dingo configuration reference](/guides/dingo/009-configuration-reference/#remote-shelley-kes-agents)
for each setting.

Restart Dingo and check its metrics:

```
sudo systemctl restart dingo
curl -s localhost:12798/metrics | grep -E '^(cardano_node_metrics_forging_enabled|dingo_forge_credentials_valid|dingo_kes_agent_connected)'
```

All three must read `1` once the node is at the tip. The log shows
`KES agent link: TLS, pinned server key` and `block producer credentials
validated` with the new `opcert_counter`. Replace `12798` with your node's
metrics port.

<br>

***

## Step 7 - Move from one producer to several, safely

Never run a producer with a local KES key beside one that signs through the
agent: the agent cannot see the local key's signatures, so the two could sign
different blocks for the same slot.

1. Set up the agent and give it a key (Steps 1 to 5). Your current producer
   keeps forging with its local key meanwhile.
2. In a gap between leader slots, switch the current producer to the agent
   (Step 6) and move its `kes.skey` away. It is now the only producer, and it
   signs through the agent.
3. Switch on each further producer the same way.
4. Disable anything that could start a producer with a local key, such as a
   failover script or an old service.

The new certificate has a higher counter. Once the pool forges a block with it,
the chain rejects any block made with an older certificate.

<br>

***

## Step 8 - Check that blocks are signed

At the pool's next leader slot:

- The block is on chain, and its operational certificate counter is the new
  one.
- On every producer whose header the agent signed,
  `dingo_kes_agent_sign_success_total` and
  `cardano_node_metrics_Forge_forged_int` go up by one, and the log shows
  `block produced successfully` with the block's hash. When the producers built
  the same block, they all log the same hash.
- On a producer whose header was refused, `forge check failed` is logged with
  `a different header was already signed for this slot`, and
  `dingo_kes_agent_sign_failure_total` goes up by one.

`dingo_kes_agent_sign_latency_seconds` shows how long each signature took: a
few milliseconds for a producer on the agent host, and about one network round
trip for the others.

<br>

***

## Rotate the KES key

Rotate before `active_end` in the agent's `info`. Repeat Step 5 with a new
directory, then copy the new `node.cert` to every producer and restart them, one
at a time, in a gap between leader slots.

From `install-key` on, the agent signs only headers that carry the new
certificate, so do the install and the producer restarts in one sitting.

<br>

***

## If the agent restarts

A restart — a crash, a host reboot or an upgrade — empties the agent. Until a
key is installed again, every producer's signature request fails and the pool
makes no blocks. `info` shows `has_active_key: false`.

Repeat Step 5 straight away, then copy the new `node.cert` to every producer and
restart them. For the counter: if the pool forged a block with the previous
certificate, use one above it; if it did not, use the previous certificate's
counter again.

Plan agent upgrades and host reboots for a gap between leader slots.

<br>

***

## Troubleshooting

| You see | Meaning |
| --- | --- |
| `forge check failed` with `a different header was already signed for this slot` | Another producer won the slot. Expected; see [What a contested slot looks like](#what-a-contested-slot-looks-like). |
| `refusing unauthenticated KES peer` in the agent log | A connection without a valid client certificate. Check the producer's certificate and that it chains to the agent's CA. |
| `dingo_kes_agent_connected` stays `0` | The producer cannot reach or admit to the agent. Check the address, the server pin and that the producer's client pin is in `sign_client_spki_sha256`. |
| Dingo exits at startup about the sign timeout | `shelleyKesAgentSignTimeout` must be positive and less than `1s`. |
| `has_active_key: false` | The agent restarted or never received a key. Repeat Step 5. |
| `current_period` does not match the chain | The network values in the agent's profile are wrong. |

#### Congratulations! Your pool now forges from several producers through one KES agent.
