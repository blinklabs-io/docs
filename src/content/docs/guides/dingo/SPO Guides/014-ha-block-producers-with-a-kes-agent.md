---
title: Run Redundant Block Producers with a KES Agent
description: SPO Guide for Dingo Pools - Run two or more Dingo block producers for one pool, all forging, with a Bursa KES agent that signs only the first header for each slot.
---

This guide runs two or more Dingo block producers for the same pool at the same
time. Every producer forges, so the pool keeps making blocks while one of them
is stopped, restarting, upgrading or stuck.

None of the producers holds the KES signing key. A Bursa KES agent holds it and
signs block headers for them. The producers share the pool's keys, so they all
lead the same slots and each one builds a block at every leader slot. The agent
signs the first header it receives for a slot. It signs the same header again for
another producer, and refuses any different header for that slot (see
[What happens at a leader slot](#what-happens-at-a-leader-slot)), so the pool
never signs two different blocks for one slot.

The guide covers Dingo v0.94.2 and Bursa v0.30.0, run with `systemd` on Linux.

⚠️ Check the [Recommended Network Compatibility](/guides/dingo/spo-guides/000-spo-guide/) table before you run a Dingo block producer on a network.

<br>

***

## How it fits together

| Part | Holds | Does |
| --- | --- | --- |
| KES agent host | The Bursa KES agent, with the KES signing key sealed in a local SQLite file | Signs one header per slot, over mutual TLS |
| Producer A, producer B, … | `vrf.skey` and the operational certificate (`node.cert`) | Forge blocks and send each header to the agent to sign |
| Your cold environment | The cold key (`node.skey`) and its counter | Issues the operational certificate for the agent's KES key |

The agent can run on one of the producers or on a host of its own. A producer
on the same host signs over the local network stack in a few milliseconds. A
producer on another host waits one network round trip for each signature.

### What this protects against, and what it does not

- ✅ A producer stops, restarts, is upgraded or stalls: the other producers keep
  forging.
- ✅ Every producer builds a block at every leader slot: the agent signs one
  block per slot.
- ✅ The agent restarts or its host reboots: it loads the installed key from
  its store, sealed with [age](https://age-encryption.org), so no new key or
  certificate is needed.
- ⛔ The agent host goes down: no producer can sign until it is back. The agent
  is a single point of failure for signing.

[Remove the single points of failure](#remove-the-single-points-of-failure)
adds an agent on each producer and a shared database, which closes that gap.

### What happens at a leader slot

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
- Relays that can dial every producer. Each producer must be a local root in
  your relays' topology, or its blocks do not leave it: they lose to the next
  pool's block at the same height.
- A host for the KES agent. Bursa ships Linux builds for `amd64` and `arm64`.
- A private network between the producers and the agent host. Keep the round
  trip well under a second: Dingo bounds each signature with
  `shelleyKesAgentSignTimeout`, which must be less than `1s`. This guide uses
  `900ms`.
- Clocks synchronised with NTP on every host. The agent refuses a header for a
  slot more than 5 seconds ahead of its own clock.
- `openssl`, `jq`, `cardano-cli` and [`age`](https://age-encryption.org).

<br>

***

## Step 1 - Install Bursa on the agent host

⚠️ On the KES agent host.

```
mkdir -p $HOME/kes-agent/bin && cd $HOME/kes-agent/bin
wget https://github.com/blinklabs-io/bursa/releases/download/v0.30.0/bursa-v0.30.0-linux-amd64.tar.gz
sha256sum bursa-v0.30.0-linux-amd64.tar.gz
```

Compare the `sha256sum` output with the digest shown for the file on the
[release page](https://github.com/blinklabs-io/bursa/releases/tag/v0.30.0).
Stop if they differ. Only then extract and run it:

```
tar -xzf bursa-v0.30.0-linux-amd64.tar.gz && rm bursa-v0.30.0-linux-amd64.tar.gz
./bursa --help
```

On an ARM64 host, use `bursa-v0.30.0-linux-arm64.tar.gz`.

<br>

***

## Step 2 - Create the certificates

The agent and the producers authenticate each other with TLS 1.3
certificates. The agent verifies a producer's client certificate against the
agent's client CA and admits the producer when the SHA-256 digest of its public
key appears in the pool's list. Each producer, in turn, accepts the agent only
when the digest of the agent's public key matches its configured pin.

With Bursa v0.33.0 or later, the agent checks the certificate, key and client CA
files at every TLS handshake. New connections use changed complete files, while
established connections continue. Publish each replacement as a complete file
by renaming it over the old file or by swapping a complete Secret-volume
revision; do not expose a partial write. The agent validates the client CA file
as a whole and rejects truncated or incomplete PEM, unparsable certificates,
non-certificate PEM blocks and trailing partial fragments. If a certificate,
key or CA reload fails, the agent keeps the previous valid certificate and key
or the previous valid CA pool. The listener keeps TLS 1.3 behavior while it
reloads these files.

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
| preprod | `2022-06-01T00:00:00Z` | `1` | `86400` | `2022-06-21T00:00:00Z` |
| preview | `2022-10-25T00:00:00Z` | `2` | leave unset | leave unset |

Both use `slots_per_kes_period: 129600` and `max_kes_evolutions: 62`. Dingo
block production is intended for test networks in current releases, so this
guide does not cover mainnet.

⚠️ On the KES agent host. Create the age identity that seals the KES key in
the agent's store:

```
umask 077
age-keygen -o $HOME/kes-agent/pool/age-identity.txt
```

Then write the configuration. Replace `AGENT_IP`, the cold key, the network
values and the pins. `id -u` gives the user ID used in the socket paths, and
`age-keygen -y` fills in the identity's public key.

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
  store:
    type: sqlite
    path: $B/state/agent.db
    age_recipients: ["$(age-keygen -y $B/age-identity.txt)"]
    age_identity_file: $B/age-identity.txt
  profiles:
    - name: pool
      cold_vkey_hex: "<your cold verification key, 64 hex characters>"
      system_start: "2022-10-25T00:00:00Z"
      network_magic: 2
      # preprod only; leave both out on preview:
      # shelley_start_slot: 86400
      # shelley_start_time: "2022-06-21T00:00:00Z"
      slots_per_kes_period: 129600
      max_kes_evolutions: 62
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
- `store` keeps the KES key, sealed to the age identity, and the slot guard:
  the highest KES period the agent has authorised and the header it signed for
  each slot. A restarted agent loads the key, never goes back to an older
  period and never signs a different header for a slot it already signed.
- The file goes in `state`, the one directory the unit from Step 4 lets the
  agent write. The agent creates it, readable by its owner only. See
  [Shared store](/guides/bursa/009-configuration-reference/#shared-store) in
  the Bursa configuration reference for the path and file rules.
- The file holds the sealed key. Back it up only together with the age
  identity, kept somewhere else, and never copy either to another host that
  runs an agent.
- Leave `control_client_spki_sha256` unset, so key management stays on the
  agent host's local control socket.

Optionally, authorize clients by the exact, non-empty CommonName in their
CA-verified certificate with `sign_client_common_names`. Use the separate
`control_client_common_names` list for remote control clients. Each list is
role-specific, can complement its corresponding SPKI list, and does not admit a
client without a certificate that the configured client CA verifies. Control
authorization does not grant signing authority. Bursa trims surrounding spaces
in entries and matches CommonNames exactly. The verified certificate subject
must contain exactly one non-empty CommonName and no other subject attributes.
See the [Bursa configuration
reference](/guides/bursa/009-configuration-reference/#kes_agent) for the
profile and environment-variable forms.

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

Until the first key is installed in Step 5, every start logs `shared guard
store has no period floor for this profile`, which is expected. The agent also
logs `server_spki_sha256`. That value must equal the agent's server pin from
Step 2.3.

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
mkdir -p $HOME/kes-agent/pool/rotations/$(date -u +%Y%m%dT%H%M%S) && cd $_
$HOME/kes-agent/bin/bursa kes-agent control --config $HOME/kes-agent/pool/config.yaml \
  --profile pool gen-staged-key --out kes.vkey
```

The reply shows `staged_kes_vkey`, and `kes.vkey` holds the same key. The
agent keeps the staged key, sealed, in its store until Step 5.3 installs it.

### Step 5.2 - Issue the operational certificate

Copy `kes.vkey` to your cold environment. Use the KES period from the agent's
`current_period`.

The counter must be one above the counter of the last certificate the pool
forged a block with: a block whose counter is two or more above the chain's is
rejected, and the agent does not check this for you. `cardano-cli` uses the
value in `node.counter` and then adds one to the file, so check what it holds
first:

```
jq -r .description node.counter
```

If it is not one above the counter on chain, for example because you issued a
certificate the pool never forged with, set it. Replace `N` with the on-chain
counter plus one:

```
cardano-cli conway node new-counter \
  --cold-verification-key-file node.vkey \
  --counter-value N \
  --operational-certificate-issue-counter-file node.counter
```

The on-chain counter is the operational certificate number in the pool's
latest block on any explorer. A pool that has never forged a block has no
counter on chain: issue its first certificate with counter `0`, which is what
a new `node.counter` holds. Do not take it from your own producer: it counts
a block it forged as soon as it adopts it, even if the network never accepts
that block.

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
and add the agent. Replace `DINGO_HOME` with the full path that
`echo $DINGO_HOME` prints, where `vrf.skey` and the new `node.cert` are:

```
blockProducer: true
shelleyVrfKey: "DINGO_HOME/vrf.skey"
shelleyOperationalCertificate: "DINGO_HOME/node.cert"
shelleyKesAgentAddress: "AGENT_IP:7000"
shelleyKesAgentProfile: "pool"
shelleyKesAgentServerSpkiSha256: "<the agent's server pin>"
shelleyKesAgentClientCertFile: "DINGO_HOME/kes-agent-client/client.crt"
shelleyKesAgentClientKeyFile: "DINGO_HOME/kes-agent-client/client.key"
shelleyKesAgentSignTimeout: 900ms
```

Dingo refuses to start with both `shelleyKesKey` and an agent address. Before
the restart, disable any failover script or service that could start a
producer with a local key (see [Step 7](#step-7---move-from-one-producer-to-several-safely)).
Move the old `kes.skey` off the producer: from now on, no producer of this pool may hold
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
2. Disable anything that could start a producer with a local key, such as a
   failover script or an old service, before any producer switches.
3. In a gap between leader slots, switch the current producer to the agent
   (Step 6) and move its `kes.skey` away. It is now the only producer, and it
   signs through the agent.
4. Add each further producer to your relays' topology as a local root, so the
   relays pull its blocks, then switch it on the same way.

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

A restart, whether a crash, a host reboot or an upgrade, loads the installed
key from the store. The log shows
`loaded installed KES key from the shared key store`, and `info` shows
`has_active_key: true` with the same `active_issue_number`. No new key or
certificate is needed. Producers cannot sign while the agent is down, so plan
agent upgrades and host reboots for a gap between leader slots.

If `info` shows `has_active_key: false` after a restart, the store has no
installed key, for example because the file was lost.
Repeat Step 5 straight away, then copy the new `node.cert` to every producer
and restart them. For the counter: if the pool forged a block with the
previous certificate, use one above it; if it did not, use the previous
certificate's counter again, which means setting `node.counter` back with
`new-counter` (see Step 5.2).

<br>

***

## Remove the single points of failure

With one agent, the agent host is a single point of failure. To remove it,
run an agent on each producer and give the agents a shared store: a PostgreSQL database that holds the slot guard and
the KES key, sealed with [age](https://age-encryption.org). Patroni keeps one
copy of that database on each producer and promotes the other copy when the
current primary fails.

| Host | Runs |
| --- | --- |
| Producer A | Dingo, a KES agent, PostgreSQL with Patroni, an etcd member |
| Producer B | Dingo, a KES agent, PostgreSQL with Patroni, an etcd member |
| A third, always-on host | An etcd member only. It holds no key and runs no database. |

Patroni needs three etcd members so that two can still agree on a leader when
one host is down. The third host is only a witness: a small VPS or a home
server will do.

The two producers must have the same CPU architecture and the same PostgreSQL
major version. PostgreSQL copies its data files byte for byte between them,
which works only between like machines. Keep the database on the producers
themselves: every signature first writes a guard row, and with the primary on
the same host that write costs one local commit plus one round trip to the
other producer.

How it behaves, measured with both producers on one local network and the
witness at another site:

| Event | What happens |
| --- | --- |
| Normal signing | 5 to 14 ms per signature, guard write included. |
| An agent restarts | It loads the installed key from the database within seconds. No new key or certificate. |
| The primary database fails and stays down | Signing is refused for 30 to 50 seconds, until Patroni promotes the other copy, then resumes. The promoted copy still refuses a different header for every slot already signed. |
| A whole producer goes down: Dingo, agent, database and etcd member | Same as above: the other producer signs again once its database is promoted. |
| The failed database comes back | It rejoins as the standby by itself. |
| The third host is down | Nothing changes. |
| Both databases are down | Signing is refused. No signature is ever given without a guard write. |

When one producer's agent stops, that producer signs through the other agent:
`shelleyKesAgentAddresses` is a failover list (see
[Step H.5](#step-h5---point-each-producer-at-both-agents)).

A refused signature costs the block at that slot. It never produces a second
block.

With producers at different sites, every signature also waits one round trip
between them, for the guard write to reach the standby. Keep that round trip
well under the producers' 900 ms sign timeout; a few tens of milliseconds is
comfortable.

### Step H.1 - Run etcd on the three hosts

Run etcd on a private network between the hosts, such as WireGuard or
Tailscale. Its client and peer ports carry no authentication in this setup,
and anyone who can write to etcd can change which database Patroni treats as
the primary, which could bring back a copy that lacks recent guard rows.
Allow ports `2379` and `2380` from the three hosts only, and Patroni's REST
API (`8008`, no authentication by default) and PostgreSQL (`5433`) from the
two producers only, with a firewall or
your private network's access rules.

⚠️ On each of the three hosts. Replace `NAME` with `a`, `b` or `w`, `MY_IP`
with the host's own address, and the three addresses in `--initial-cluster`.
Use `linux-arm64` in place of `linux-amd64` on ARM.

```
cd ~
wget https://github.com/etcd-io/etcd/releases/download/v3.6.17/etcd-v3.6.17-linux-amd64.tar.gz
tar -xzf etcd-v3.6.17-linux-amd64.tar.gz
sudo install etcd-v3.6.17-linux-amd64/etcd etcd-v3.6.17-linux-amd64/etcdctl /usr/local/bin/
sudo mkdir -p /var/lib/etcd && sudo chown $USER /var/lib/etcd
sudo tee /etc/systemd/system/etcd.service > /dev/null <<EOT
[Unit]
Description=etcd for Patroni
After=network-online.target
[Service]
User=$USER
ExecStart=/usr/local/bin/etcd --name NAME --data-dir /var/lib/etcd \
  --listen-peer-urls http://MY_IP:2380 --initial-advertise-peer-urls http://MY_IP:2380 \
  --listen-client-urls http://MY_IP:2379,http://127.0.0.1:2379 --advertise-client-urls http://MY_IP:2379 \
  --initial-cluster a=http://PRODUCER_A_IP:2380,b=http://PRODUCER_B_IP:2380,w=http://WITNESS_IP:2380 \
  --initial-cluster-token kes-agent-pg --initial-cluster-state new
Restart=on-failure
RestartSec=5
[Install]
WantedBy=multi-user.target
EOT
sudo systemctl daemon-reload
sudo systemctl enable --now etcd
```

Once all three are up, `etcdctl endpoint health --cluster` lists three healthy
members.

### Step H.2 - Run PostgreSQL with Patroni on both producers

⚠️ On both producers. These commands are for Debian 13 with PostgreSQL 18
from the [PostgreSQL apt repository](https://www.postgresql.org/download/linux/debian/).

```
sudo apt update && sudo apt install -y postgresql-common
sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y
sudo apt install -y postgresql-18 patroni python3-etcd
sudo systemctl disable --now postgresql
```

The second line adds the PostgreSQL apt repository; Debian 13's own archive
has no PostgreSQL 18.

Patroni runs the database from now on; the distribution's own cluster stays
stopped.

The agents connect with `sslmode=verify-full`, so the database needs a TLS
certificate. Use the CA from Step 2, and issue one certificate per producer
with the producer's address, `127.0.0.1` and `localhost` as names: Patroni's
own replication connections go to the local address and verify the name too.

⚠️ On producer A, which holds the CA from Step 2. Replace the two addresses:

```
umask 077
cd ~/kes-agent/pool/pki
for p in a:PRODUCER_A_IP b:PRODUCER_B_IP; do
  n=${p%%:*} ip=${p#*:}
  openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out pg-$n.key
  openssl req -new -key pg-$n.key -subj "/CN=pg-$n" -out pg-$n.csr
  printf "subjectAltName=IP:$ip,IP:127.0.0.1,DNS:localhost\nextendedKeyUsage=serverAuth\n" > pg-$n.ext
  openssl x509 -req -in pg-$n.csr -CA ca.crt -CAkey ca.key -CAserial ca.srl \
    -days 825 -sha256 -extfile pg-$n.ext -out pg-$n.crt
done
```

Copy `pg-b.key`, `pg-b.crt` and `ca.crt` to producer B, keeping mode `0600`
on the key.

⚠️ On each producer, in the directory that holds its files. On producer A
that is `~/kes-agent/pool/pki`; use `pg-b` in place of `pg-a` on producer B.

```
sudo install -d -o postgres -m 0755 /etc/patroni/tls
sudo install -o postgres -m 0600 pg-a.key /etc/patroni/tls/pg.key
sudo install -o postgres -m 0644 pg-a.crt /etc/patroni/tls/pg.crt
sudo install -o postgres -m 0644 ca.crt /etc/patroni/tls/ca.crt
```

The agents read `/etc/patroni/tls/ca.crt` too, to verify the database.

Write `/etc/patroni/config.yml`. Use `a` or `b` as `name`, the host's own
address for `MY_IP`, your private network's range in `pg_hba` (Tailscale's is
shown), and the same two new passwords on both producers:

```
scope: kes-agent
name: a

restapi:
  listen: MY_IP:8008
  connect_address: MY_IP:8008

etcd3:
  hosts: PRODUCER_A_IP:2379,PRODUCER_B_IP:2379,WITNESS_IP:2379

bootstrap:
  dcs:
    ttl: 30
    loop_wait: 10
    retry_timeout: 10
    maximum_lag_on_failover: 1048576
    synchronous_mode: true
    postgresql:
      use_pg_rewind: true
      parameters:
        wal_level: replica
        wal_log_hints: "on"
        ssl: "on"
        ssl_cert_file: /etc/patroni/tls/pg.crt
        ssl_key_file: /etc/patroni/tls/pg.key
        ssl_ca_file: /etc/patroni/tls/ca.crt
  initdb:
    - encoding: UTF8
    - locale: C
    - data-checksums
  pg_hba:
    - local all all peer
    - hostssl replication replicator 100.64.0.0/10 scram-sha-256
    - hostssl replication replicator 127.0.0.1/32 scram-sha-256
    - hostssl all all 100.64.0.0/10 scram-sha-256
    - hostssl all all 127.0.0.1/32 scram-sha-256

postgresql:
  listen: MY_IP,127.0.0.1:5433
  connect_address: MY_IP:5433
  data_dir: /var/lib/postgresql/18/patroni
  bin_dir: /usr/lib/postgresql/18/bin
  pgpass: /var/lib/postgresql/18/patroni.pgpass
  authentication:
    superuser:
      username: postgres
      password: "<superuser password>"
    replication:
      username: replicator
      password: "<replication password>"
      sslmode: verify-full
      sslrootcert: /etc/patroni/tls/ca.crt
    rewind:
      username: postgres
      password: "<superuser password>"
      sslmode: verify-full
      sslrootcert: /etc/patroni/tls/ca.crt
```

- `synchronous_mode: true` makes each commit wait until the other producer
  has it, so a promoted copy never lacks a guard row the agents relied on.
  With one producer down, Patroni lets the survivor commit alone.
- `locale: C` keeps sorting the same on both hosts whatever their C library.
- Port `5433` leaves the distribution's default port free.

```
sudo chown postgres: /etc/patroni/config.yml && sudo chmod 0600 /etc/patroni/config.yml
sudo systemctl enable --now patroni
```

Start producer A first, then producer B. Then check the cluster:

```
sudo -u postgres patronictl -c /etc/patroni/config.yml list
```

It shows one `Leader` and one `Sync Standby` that is `streaming`, with lag
`0`. The rest of this guide calls this command `patronictl list`.

### Step H.3 - Create the agents' database

⚠️ On the producer that `patronictl list` shows as `Leader`. Pick a password
for the agents' role.

```
sudo -u postgres psql -p 5433 -c "CREATE ROLE kesagent LOGIN PASSWORD '<agent password>'"
sudo -u postgres psql -p 5433 -c "CREATE DATABASE kes_agent OWNER kesagent"
sudo -u postgres psql -p 5433 -c "ALTER ROLE kesagent SET synchronous_commit = on"
```

`synchronous_commit = on` is PostgreSQL's default; setting it on the role keeps
the guard writes synchronous even if the server default is changed later. The
agent creates its own tables at first start.

### Step H.4 - Run an agent on each producer

Both agents share three things: the age identity that seals the KES key, the
TLS server key, and the list of allowed producers. Do this step and Step H.5 in
one sitting, in a gap between leader slots: both change the server pin and
`node.cert`.

These steps assume the agent from Steps 1 to 5 runs on producer A, with the CA
in `~/kes-agent/pool/pki`. If it runs on a host of its own, copy that
directory's `ca.crt`, `ca.key` and `ca.srl` to producer A, and stop and disable
that agent (`systemctl --user disable --now bursa-kes-agent`) before you restart
the agents onto the store below. An old agent left running keeps its key and
its own guard, and could sign a different header for a slot the new agents have
signed.

⚠️ On producer B. Install Bursa (Step 1), create the unit from Step 4 and
`mkdir -p $HOME/kes-agent/pool/state`. Do not start it yet.

⚠️ On producer A. Keep the age identity from Step 3, and create a server
certificate that names both producers:

```
B=$HOME/kes-agent/pool
umask 077
cd $B/pki
openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out shared.key
openssl req -new -key shared.key -subj "/CN=KES agent" -out shared.csr
printf "subjectAltName=IP:PRODUCER_A_IP,IP:PRODUCER_B_IP\nextendedKeyUsage=serverAuth\nkeyUsage=critical,digitalSignature\nbasicConstraints=critical,CA:FALSE\n" > shared.ext
openssl x509 -req -in shared.csr -CA ca.crt -CAkey ca.key -CAserial ca.srl \
  -days 825 -sha256 -extfile shared.ext -out shared.crt
chmod 0644 shared.crt
cp -p shared.crt shared.key $B/tls/
```

Bursa v0.33.0 or later applies the Step 2 handshake reload behavior to both
agents. Publish each complete certificate, key, and client CA file by renaming
it over the old file or swapping a complete Secret volume revision before copying `config.yaml`,
`age-identity.txt`, `tls/shared.crt`, `tls/shared.key` and `tls/client-ca.crt`
to the same paths on producer B. Keep mode `0600` on the keys.

Producers pin one server key for every agent address, so both agents must
present the same key. If the server key changes, update every producer's
configured SPKI pin before it opens a new session; established sessions can
continue with the old key. Compute the new server pin as in Step 2.3. If your
user ID differs between the hosts, fix the socket paths in producer B's copy of
`config.yaml`.

When the deployment does not configure `staged_key_attestation_key_file`,
staged-key attestations use the active TLS listener key and follow TLS key
rotations. A dedicated ML-DSA-65 attestation identity remains separate; pin its
`attestation_spki_sha256` value instead of the TLS server pin.

⚠️ On both producers. In the agent's `config.yaml` from Step 3, set
`attested_listen_address` to the host's own address and replace the SQLite
store with the shared one. `age-keygen -y ~/kes-agent/pool/age-identity.txt`
prints the public key for `age_recipients`:

```
kes_agent:
  # ... as in Step 3, with:
  attested_tls_cert_file: /home/YOUR_USER/kes-agent/pool/tls/shared.crt
  attested_tls_key_file: /home/YOUR_USER/kes-agent/pool/tls/shared.key
  store:
    type: postgres
    dsn_env: KESAGENT_PG_DSN
    age_recipients: ["<age1… from age-keygen>"]
    age_identity_file: /home/YOUR_USER/kes-agent/pool/age-identity.txt
```

Put the DSN, listing both databases, in `~/kes-agent/pool/env` with mode
`0600`, as one line:

```
KESAGENT_PG_DSN=postgres://kesagent:<agent password>@PRODUCER_A_IP:5433,PRODUCER_B_IP:5433/kes_agent?sslmode=verify-full&sslrootcert=/etc/patroni/tls/ca.crt&target_session_attrs=read-write&pool_min_idle_conns=1
```

- Percent-encode any URI-reserved character in the password, such as `@` as
  `%40`, `:` as `%3A` and `/` as `%2F`.
- `target_session_attrs=read-write` makes the agent use whichever host is the
  primary, and move when Patroni promotes the other.
- `pool_min_idle_conns=1` keeps a connection open between leader slots, so a
  signature does not wait for a new TLS connection.

Add `EnvironmentFile=%h/kes-agent/pool/env` to the `[Service]` section of the
unit from Step 4, then run `systemctl --user daemon-reload` and
`systemctl --user restart bursa-kes-agent`.

Do the restart in a gap between leader slots, and start producer B's agent.
The agent reads its store settings only at startup and seals a key only when
it stages one, so restarting onto the
store drops the key it held, and no producer can sign until a new one is
installed. Stage, issue and install a new key (Step 5) on producer A straight
away, using the counter rule in [If the agent restarts](#if-the-agent-restarts).
Within ten seconds producer B's agent logs
`loaded installed KES key from the shared key store`, and its `info` shows
`has_active_key: true`.

The database starts without the slots the SQLite file recorded. That is
safe: those slots are in the past, and producers only ask to sign the current
slot.

Once both agents sign from the database, delete the SQLite files on producer A
with `rm ~/kes-agent/pool/state/agent.db*`: they hold the old key.

### Step H.5 - Point each producer at both agents

⚠️ On each block producer, in a gap between leader slots. In
`/etc/dingo/dingo.yaml`, replace `shelleyKesAgentAddress` with the list, the
producer's own agent first:

```
shelleyKesAgentAddresses:
  - "PRODUCER_A_IP:7000"
  - "PRODUCER_B_IP:7000"
shelleyKesAgentServerSpkiSha256: "<the shared server pin>"
```

On producer B, list `PRODUCER_B_IP` first. Copy the new `node.cert` and restart
Dingo. Dingo signs through the first agent that admits it and moves to the next
when a signature fails on the link.

### Check the failover

In a gap between leader slots, stop one producer's agent with
`systemctl --user stop bursa-kes-agent`. At the next signature that producer
logs `KES agent link: moving to the next remote agent` and signs through the
other agent. Start the agent again: it loads the key from the database.

Then stop Patroni on the primary with `sudo systemctl stop patroni`.
`patronictl list` on the other producer shows it as `Leader` within about ten
seconds, because a stopped primary hands over its leadership; a primary that
crashes takes 30 to 50 seconds. Both agents then sign again. Start Patroni
again: the old primary rejoins as `Sync Standby`.

<br>

***

## Troubleshooting

| You see | Meaning |
| --- | --- |
| `forge check failed` with `a different header was already signed for this slot` | Another producer's header was signed first. Expected; see [What happens at a leader slot](#what-happens-at-a-leader-slot). |
| `refusing unauthenticated KES peer` in the agent log | A connection without a valid client certificate. Check the producer's certificate and that it chains to the agent's CA. |
| `TLS certificate reload failed` or `client CA reload failed` | The agent rejected a changed file and kept the last valid material. Publish a complete certificate and key pair or a complete, parseable CA bundle, then start a new connection. |
| `dingo_kes_agent_connected` stays `0` | The producer cannot reach or admit to the agent. Check the address, the server pin, and the producer's `sign_client_spki_sha256` or `sign_client_common_names` authorization. After a server key change, update the pin on every producer before opening new sessions. |
| Dingo exits at startup about the sign timeout | `shelleyKesAgentSignTimeout` must be positive and less than `1s`. |
| `has_active_key: false` | The agent never received a key, or its store lost it. Repeat Step 5; see [If the agent restarts](#if-the-agent-restarts). |
| `current_period` does not match the chain | The network values in the agent's profile are wrong. |

#### Congratulations! Your pool now forges from several producers through one KES agent.


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
