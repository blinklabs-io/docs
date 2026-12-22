---
title: Raspberry Pi Block Producer with History Expiry
description: SPO Guide for Dingo Pools - Run a Dingo block producer with history expiry on Ubuntu on a Raspberry Pi, with an optional Bursa KES agent and an optional Bursa signer.
---

This guide sets up a Dingo block producer on a Raspberry Pi running Ubuntu Server.
The node runs with history expiry, so it keeps only recent block bodies and fits on a small disk.

Two parts are optional and independent of each other:

- **KES agent**: `bursa kes-agent` holds the KES signing key in memory instead of a key file on the node.
- **Signer**: `bursa signer` issues operational certificates from a cold key held in a custody backend, so the cold key never sits on a laptop.

⚠️ Check the [Recommended Network Compatibility](/guides/dingo/spo-guides/000-spo-guide/) table before you run a Dingo block producer on a network. The examples use preview.

## What you need

- A 64-bit Raspberry Pi with Ubuntu Server (arm64), booting from a USB 3 drive plugged into one of the blue USB 3 ports. An SD card is too slow and wears out.
- A registered stake pool: cold key, VRF key, and a relay the producer can reach.
  See [Generate Pool Keys](/guides/dingo/spo-guides/002-generate-pool-keys/) and [Register Pool](/guides/dingo/spo-guides/005-register-pool/).
- A wired network connection and a fixed address for the Pi.

## How the pieces fit

| Setup | Where the KES key lives | Where the cold key lives |
|---|---|---|
| Key file | A file on the Pi | Offline |
| Local KES agent | In the agent's memory, on the Pi | Offline |
| Remote KES agent | In the agent's memory, on another host | Offline |
| Any of the above, with a signer | Unchanged | In the signer's custody backend |

Pick one KES source. Dingo refuses to start with both a KES key file and an agent configured.
The VRF key and the operational certificate stay on the Pi as files in every setup.

## Step 1 - Fix the clock first

A Raspberry Pi has no battery-backed clock.
After a power cycle it boots with an old time and corrects it some seconds later.
A node started before the correction computes the wrong slot.

Install chrony and enable the service that waits for synchronisation:

```
sudo apt update
sudo apt install -y chrony
sudo systemctl enable --now chrony chrony-wait
```

Check the clock before you start anything:

```
timedatectl | grep synchronized
```

It must say `System clock synchronized: yes`.

## Step 2 - Install Dingo

Download the `linux-arm64` archive from the [Dingo releases](https://github.com/blinklabs-io/dingo/releases) page.
Replace the version with the latest release:

```
 DINGO_VERSION=v0.100.0
curl -LO https://github.com/blinklabs-io/dingo/releases/download/${DINGO_VERSION}/dingo-${DINGO_VERSION}-linux-arm64.tar.gz
tar -xzf dingo-${DINGO_VERSION}-linux-arm64.tar.gz
sudo install -m 0755 dingo /usr/local/bin/dingo
dingo version
```

Create a user and directories for the node:

```
sudo useradd --system --create-home --home-dir /var/lib/dingo --shell /usr/sbin/nologin dingo
sudo install -d -o dingo -g dingo -m 0700 /var/lib/dingo/data /var/lib/dingo/tmp /var/lib/dingo/dl
sudo install -d -o dingo -g dingo -m 0700 /etc/dingo/keys
```

## Step 3 - Start with history expiry on

History expiry replaces old block bodies with a small marker once they are older than the stability window.
The node keeps its indexes and ledger state, and can still validate and forge.

> **Important:** Turn history expiry on before the first start, including any manual `dingo mithril sync`. A database created without it stores blocks in a different layout, and Dingo then refuses to enable history expiry on that database. The setting is also one-way: once on for a database, it cannot be turned off.

With `--mithril-enabled` and `--history-expiry-enabled` together, the node restores a Mithril snapshot on first start and keeps only recent history.

Create `/etc/systemd/system/dingo.service`:

```
[Unit]
Description=Dingo Cardano node
Wants=network-online.target
After=network-online.target time-sync.target chrony.service

[Service]
Type=simple
User=dingo
Group=dingo
WorkingDirectory=/var/lib/dingo
Environment=TMPDIR=/var/lib/dingo/tmp
# Wait until chrony has corrected the clock (up to 5 minutes).
ExecStartPre=/usr/bin/chronyc waitsync 60 0 0 5
ExecStart=/usr/local/bin/dingo serve \
  --network preview \
  --storage-mode core \
  --data-dir /var/lib/dingo/data \
  --history-expiry-enabled \
  --mithril-enabled \
  --mithril-download-dir /var/lib/dingo/dl \
  --port 3001 \
  --socket-path /var/lib/dingo/dingo.socket
Restart=on-failure
RestartSec=15
TimeoutStartSec=360
TimeoutStopSec=infinity
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
```

`TimeoutStopSec=infinity` lets systemd wait for storage to close cleanly, as in [Dingo Node Setup](/guides/dingo/spo-guides/001-dingo-node-setup/).

Start it as a plain node first, without forging:

```
sudo systemctl daemon-reload
sudo systemctl enable --now dingo
journalctl -u dingo -f
```

Wait until the node has caught up with the chain before you add keys.
Metrics are served on `127.0.0.1:12798`:

```
curl -s localhost:12798/metrics | grep -E "^cardano_node_metrics_(slotNum|blockNum|epoch)_int"
```

## Step 4 - Point the producer at your relays

A block producer should talk only to your own relays.
Write a topology file that lists them and pass it with `--topology /etc/dingo/topology.json`.
See [Topology Setup Overview](/guides/dingo/spo-guides/012-topology-setup-overview/).

## Step 5 - Choose the KES source

### Option A - KES key file

This is the simplest setup. The KES key is a file on the Pi.

Copy `vrf.skey`, `kes.skey` and `node.cert` to `/etc/dingo/keys`, owned by `dingo` with mode `0400`.
Add these flags to `ExecStart`:

```
  --block-producer \
  --shelley-vrf-key /etc/dingo/keys/vrf.skey \
  --shelley-kes-key /etc/dingo/keys/kes.skey \
  --shelley-opcert /etc/dingo/keys/node.cert
```

Then go to [Step 7](#step-7---restart-and-check-forging).

### Option B - Local KES agent on the Pi

The agent runs beside the node and serves it over a Unix socket.
It has two modes:

- `serve-key`: the agent hands the current KES key to the node, which signs headers itself.
- `sign`: the node sends each header to the agent and gets a signature back. The key never leaves the agent.

Install Bursa from the `linux-arm64` archive on the [Bursa releases](https://github.com/blinklabs-io/bursa/releases) page to `/usr/bin/bursa`.
Install the unit file `packaging/signer/bursa-kes-agent.service` from the Bursa repository and create its user:

```
sudo groupadd --system bursa-kes-agent
sudo useradd --system --no-create-home --shell /usr/sbin/nologin -g bursa-kes-agent bursa-kes-agent
sudo usermod -aG bursa-kes-agent dingo
sudo install -d -m 0750 -o root -g bursa-kes-agent /etc/bursa/kes-agent
```

Copy the pool's cold **verification** key to `/etc/bursa/kes-agent/cold.vkey`.
The agent never holds the cold signing key.

Create `/etc/bursa/kes-agent/kes-agent.yaml`. This example is for preview:

```
kes_agent:
  mode: "sign"
  service_socket: "/run/bursa/kes-agent/service.sock"
  control_socket: "/run/bursa/kes-agent/control.sock"
  # The node's user reaches the service socket through the group.
  service_socket_mode: "0660"
  # The control socket can install and drop keys. Keep it owner-only.
  control_socket_mode: "0600"
  cold_vkey_file: "/etc/bursa/kes-agent/cold.vkey"
  # From the network's Shelley genesis file.
  system_start: "2022-10-25T00:00:00Z"
  slots_per_kes_period: 129600
  max_kes_evolutions: 62
  guard_file: "/var/lib/bursa/kes-agent/guard.json"
```

Take `system_start`, `slots_per_kes_period` and `max_kes_evolutions` from your network's Shelley genesis file.
Preprod and mainnet also need `shelley_start_slot` and `shelley_start_time`; without them the agent refuses every header.
The values are in Bursa's `docs/signer/kes-agent.example.yaml`.

Start the agent, then install a key as described in [Step 6](#step-6---create-and-rotate-the-kes-key-in-an-agent):

```
sudo systemctl enable --now bursa-kes-agent
```

Copy `vrf.skey` and `node.cert` to `/etc/dingo/keys` and add these flags to the Dingo `ExecStart`:

```
  --block-producer \
  --shelley-vrf-key /etc/dingo/keys/vrf.skey \
  --shelley-opcert /etc/dingo/keys/node.cert \
  --shelley-kes-agent-socket /run/bursa/kes-agent/service.sock \
  --shelley-kes-agent-mode sign
```

Add `bursa-kes-agent.service` to the `After=` line of the Dingo unit so the socket exists when the node starts.

A KES key held only in the agent's memory is lost when the agent restarts or the Pi reboots.
After a restart, stage and install a new key, or configure the agent's sealed key store described in Bursa's `docs/signer/kes-agent.md`.

### Option C - Remote KES agent on another host

The agent runs on a separate machine in `sign` mode and the Pi connects to it over TLS 1.3.
The agent admits a signing session only from a client certificate it has pinned, so plain TCP and connections without a client certificate do not work for signing.

Set up the agent host, the certificates and the pins as in Steps 1 to 5 of [Run Redundant Block Producers with a KES Agent](/guides/dingo/spo-guides/014-ha-block-producers-with-a-kes-agent/).
That guide works for a single producer too.

Copy `vrf.skey`, `node.cert`, the client certificate and its key to `/etc/dingo/keys` and add these flags to the Dingo `ExecStart`:

```
  --block-producer \
  --shelley-vrf-key /etc/dingo/keys/vrf.skey \
  --shelley-opcert /etc/dingo/keys/node.cert \
  --shelley-kes-agent-address AGENT_IP:7000 \
  --shelley-kes-agent-client-cert-file /etc/dingo/keys/kes-client.crt \
  --shelley-kes-agent-client-key-file /etc/dingo/keys/kes-client.key \
  --shelley-kes-agent-server-spki-sha256 <agent pin>
```

The node must get each signature back in under one second. The default limit is 500 ms.
Keep the agent on a link with low, steady latency. A slow link means missed blocks.

To fail over between agents, list them in order with `--shelley-kes-agent-addresses`.

## Step 6 - Create and rotate the KES key in an agent

This step is for a local agent set up as in Option B.

- **KES key file:** generate a new KES key pair and operational certificate as in Steps 1 to 6 of [Generate Pool Keys](/guides/dingo/spo-guides/002-generate-pool-keys/), replace `kes.skey` and `node.cert` in `/etc/dingo/keys`, then restart the node.
- **Remote agent:** follow Step 5 and "Rotate the KES key" in [Run Redundant Block Producers with a KES Agent](/guides/dingo/spo-guides/014-ha-block-producers-with-a-kes-agent/). That agent runs under a different user and config path than the commands below.

Run these on the Pi. `--out` refuses to replace an existing file, so work in a new, empty directory for each rotation:

```
rotation_dir=$(mktemp -d "./rotation-$(date +%F)-XXXXXX") &&
  cd "$rotation_dir" &&
  sudo bursa kes-agent control \
  --config /etc/bursa/kes-agent/kes-agent.yaml gen-staged-key --out kes.vkey
```

Issue an operational certificate for `kes.vkey` with the cold key.
Do this offline, or through a signer as described below.
The counter must be one above the counter of the last certificate the pool forged a block with.
Step 5.2 of [Run Redundant Block Producers with a KES Agent](/guides/dingo/spo-guides/014-ha-block-producers-with-a-kes-agent/) shows how to find it.

```
bursa cert op-cert --kes-vkey kes.vkey --cold-skey cold.skey \
  --counter <next counter> --kes-period <current KES period> --out node.cert
```

Install it in the agent and check the result:

```
sudo bursa kes-agent control \
  --config /etc/bursa/kes-agent/kes-agent.yaml install-key --opcert node.cert
sudo bursa kes-agent control \
  --config /etc/bursa/kes-agent/kes-agent.yaml info
```

The agent checks the certificate against the cold verification key before it accepts the key.

Then give the node the new certificate. Replace `/etc/dingo/keys/node.cert` and restart the node, in a gap between leader slots:

```
sudo systemctl restart dingo
```

From `install-key` on, the agent signs only headers that carry the new certificate, so do the install and the restart in one sitting.

Rotate before the KES key reaches its last evolution. On preview that is 62 periods of 129600 slots, about 93 days.

### Optional - Issue the certificate through a signer

`bursa signer` is an HTTP signing service that holds the cold key in a custody backend such as Vault, PKCS#11 or SOPS.
It replaces the offline `bursa cert op-cert` step. It does not replace the KES agent.

The flow is:

1. `gen-staged-key` on the agent, with `--attestation-out` if the signer pins the agent.
2. Send an `opcert` request to the signer's `/v1/sign` endpoint with the KES verification key, the counter and the KES period.
3. Assemble the certificate from the returned signature and run `install-key`.

The signer issues a certificate only when its access list allows the caller to use that cold key for that KES key or agent.
A signer that listens beyond loopback requires TLS, and can require client certificates.
Setup, access lists and the request format are in Bursa's `docs/signer/runbook.md` and `docs/signer/openapi.yaml`.

## Step 7 - Restart and check forging

```
sudo systemctl daemon-reload
sudo systemctl restart dingo
```

Check the forging credentials and, with an agent, the agent link:

```
curl -s localhost:12798/metrics | grep -E "^dingo_(forge_credentials_valid|kes_agent_connected|kes_agent_sign_(success|failure)_total)"
```

- `dingo_forge_credentials_valid` should be `1`.
- `dingo_kes_agent_connected` should be `1` when you use an agent.
- `dingo_kes_agent_sign_failure_total` should stay at `0`.

See [Check Block Schedule](/guides/dingo/spo-guides/011-check-block-schedule/) to find your next leader slot.

## Step 8 - Monitoring on the Pi

The Pi can run its own Prometheus and Grafana, so the dashboards are one browser tab away on your network.

Install Prometheus and node exporter from Ubuntu:

```
sudo apt install -y --no-install-recommends prometheus prometheus-node-exporter
```

Keep both on loopback. Only Grafana needs to be reachable from other machines.
Set the `ARGS` line in `/etc/default/prometheus`:

```
ARGS="--web.listen-address=127.0.0.1:9090"
```

And in `/etc/default/prometheus-node-exporter`:

```
ARGS="--web.listen-address=127.0.0.1:9100"
```

Replace the contents of `/etc/prometheus/prometheus.yml` with the two scrape jobs the dashboards use:

```
global:
  scrape_interval: 15s
scrape_configs:
  - job_name: dingo
    static_configs:
      - targets: ['localhost:12798']
  - job_name: node
    static_configs:
      - targets: ['localhost:9100']
```

Restart both:

```
sudo systemctl restart prometheus prometheus-node-exporter
```

Install Grafana from the Grafana package repository:

```
sudo install -d -m 0755 /etc/apt/keyrings
curl -fsSL https://apt.grafana.com/gpg.key | sudo gpg --dearmor -o /etc/apt/keyrings/grafana.gpg
echo "deb [signed-by=/etc/apt/keyrings/grafana.gpg] https://apt.grafana.com stable main" | sudo tee /etc/apt/sources.list.d/grafana.list
sudo apt update
sudo apt install -y grafana
```

Grafana listens on port `3000` on every interface, and its default login is `admin` / `admin`.
Set your own password before the first start. In `/etc/grafana/grafana.ini`, under `[security]`:

```
admin_password = <your password>
```

Then start it:

```
sudo systemctl enable --now grafana-server
```

Then follow [Dingo Grafana Dashboards](/guides/dingo/spo-guides/008-grafana-dashboard/) from its step 1: install the Business Text plugin, add the Prometheus datasource and provision the dashboards.
Every dashboard needs the Business Text plugin for its header panel.

To scrape the node from another host instead, set `--metrics-bind-addr`. Metrics listen on loopback by default.

## Things that go wrong

| Symptom | Cause |
|---|---|
| Node refuses to start with history expiry | The database was created without it. Start again with an empty data directory. |
| Node starts in the wrong slot after a power cut | It started before the clock was corrected. Check `chrony-wait` and the `ExecStartPre` line. |
| Agent refuses every header on preprod or mainnet | `shelley_start_slot` and `shelley_start_time` are missing. |
| Remote agent refuses the session | The client certificate is not listed in `sign_client_spki_sha256`, or the link is plain TCP. |
| Node cannot open the agent socket | The `dingo` user is not in the `bursa-kes-agent` group, or `service_socket_mode` is still `0600`. |
| Agent has no key after a reboot | The key was only in memory. Stage and install a new one. |


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
