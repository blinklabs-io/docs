---
title: Managed Customer Routing and Configuration Reference
description: Configure Adder managed customer routing, reload its configuration, and interpret routing status and delivery evidence.
---

# Managed customer routing and configuration

## Overview

This reference describes Adder's opt-in managed mode. Managed mode reads one
ChainSync stream, applies independent filter lanes for named customers, and
sends matching events to customer destinations. The [operating mode
overview](/guides/adder/002-operating-mode-overview/) explains how managed mode fits with
Adder's other operating modes. The [command reference](/guides/adder/006-command_list/)
lists the complete CLI; this page describes the managed flags and their
runtime behavior.

Managed mode does not change ordinary CLI or embedded pipelines when
`--managed-config-dir` is absent. Those pipelines retain their existing
filters, output backpressure, configuration precedence, HTTP API, and public
`/events` stream.

## Activation and prerequisites

Set `--managed-config-dir` to select managed mode. Adder then requires the
`chainsync` input with the following settings:

- `intersect-tip=true`
- `auto-reconnect=true`
- no `state-path`
- no explicit `intersect-point`
- no global filter options

Managed mode uses the ChainSync source as a live tail. The ordinary HTTP API
and public `/events` stream do not start. A process restart can lose events
between runs because Adder starts at the then current tip. During an
in-process reconnect, Adder can replay recent events or emit a rollback. Neither the
router nor its enabled plugins persists a delivery queue.

The source can connect to Dingo or a public Cardano peer. All customer lanes
share this one input; the configuration assigns each matching event to its
destinations.

## Cloud-managed enrollment

Cloud-managed workers require a named ChainSync network. Set `network` on the
`chainsync` input before starting a cloud-managed worker.
If the configuration sets `network-magic`, it must agree with the named network.
Adder registers the resolved values, for example
`{"network":"preview","network_magic":2}`.
Adder rejects a configuration when the named network and `network-magic` resolve to
different networks.

Upgrade the API in mainnet-only mode first. Keep the original registration,
heartbeat, and configuration response fields for existing workers and
registrations without a request body because older workers reject unknown
fields. Upgrade all workers before requiring named enrollment or enabling a
second network. Use a different enrollment credential for each network.

Registration and every configuration response must echo the expected `network`
as a string. A missing, malformed, or mismatched confirmation stops the worker;
restart the supervisor and enroll the worker again after correcting the
configuration. Registrations without a request body remain available only when
both network fields are omitted.

### Local test limits

During registration, Adder advertises `X-Adder-Local-Tests: 1`. A control
server can return a `local_tests` object keyed by account and filter, for
example:

```json
{"alice":{"blocks":2}}
```

Each configured count must be from `1` through `3`. An omitted `local_tests`
field preserves legacy reporting until the lease receives explicit limits.
An empty object `{}` or JSON `null` disables Local reporting. A successful
report response consumes one allowance; HTTP `410 Gone` also consumes the
allowance and ends that limited test early. An unchanged customer revision
retains its remaining count unless the limits are disabled. During
reassignment, Adder uses the lower of the saved and incoming count. A new
customer revision starts a new test. The control server must persist remaining
counts across reloads, reassignment, and worker replacement.

When the registration response contains `X-Adder-Local-Matches: 1`, Adder
posts the newest match for each account and rule to
`/worker/v1/{id}/matches` every two seconds. Adder retains up to `256` pending
keys. For an event larger than `64 KiB`, it sends a bounded summary
that retains transaction context, compact fee and output details, and an
`omittedAddresses` count for addresses excluded from the summary. The summary
also identifies truncation and the original event size. Capacity or memory limits can prevent retention; Adder increments
`local_dropped` for each such match. Removing or replacing an assignment
retires its pending reports and cancels an active report. Local reporting does
not block webhooks or heartbeats.

## Operator flags and prerequisites

The managed flags are:

| Flag | Default | Purpose |
| --- | --- | --- |
| `--managed-config-dir` | Empty | Enables managed mode and identifies the directory containing `manifest.json` and customer files. |
| `--managed-credentials-dir` | Empty | Identifies the directory containing restricted credential files. |
| `--managed-log-dir` | Empty | Identifies the trusted local directory for managed `log` destinations. |
| `--managed-token-file` | Empty | Identifies the restricted file containing the operator API token. |
| `--managed-address` | `127.0.0.1:8081` | Sets the private managed API listener address. Adder accepts only a literal loopback address. |
| `--managed-allow-hosts` | Empty | Lists operator-approved webhook hostnames. |
| `--managed-allow-local-targets` | `false` | Allows loopback webhook receivers for local tests. |
| `--shai-origin` | `ADDER_SHAI_ORIGIN` | Selects the Shai origin for managed market alerts. |

The managed API listener accepts only a literal loopback address. Provide
remote operator access through a separately administered secure tunnel. The
`--managed-allow-local-targets` flag is an explicit exception for loopback
webhook receivers used in local tests. Except for public cloud `format=adder`
JSON receivers described below, other webhook targets require HTTPS, an
approved hostname, and a public destination address.

Set `--shai-origin` or `ADDER_SHAI_ORIGIN` to an origin, not a path. Use HTTPS
for remote hosts or literal loopback HTTP for tests. Adder uses this feed for
market alerts when the worker uses a `mainnet` ChainSync input; see
[Market alerts](#market-alerts) for the required configuration.

Store the token in a restricted regular file. Keep one line with at least 32
characters in the file and keep the token out of URLs. On Unix, credential and
operator token files require mode `0600` or stricter. On Windows, ownership
must belong to the running account, `LocalSystem`, or `Administrators`, and
the Windows access control list can grant access only to those identities.

## Publish configuration files

The operator owns the configuration and credential files. Adder never writes
these files. Publish a complete bundle by atomic replacement in this order:

1. Publish credential files.
2. Publish customer files.
3. Publish `manifest.json` last.

Increment the manifest `generation` for a full publication and increment each
changed customer `revision`. Use private operator-owned directories. Keep a
protected known-good bundle outside the live publication directory so a
rejected update can be restored or replaced with a corrected revision.

The initial bundle must contain at least one customer before Adder starts.
Adder confines every manifest and customer file reference to its configured
directory and accepts only safe basenames. Customer IDs must remain unique
when compared without ASCII letter case, including identities removed earlier
in the same run. Manifest file references must also remain unique without
ASCII letter case. Restart clears the in-memory history of applied identities
and revisions.

### Manifest

The manifest contains a positive generation and at least one customer
reference. Each reference repeats the customer's ID and revision and names a
customer file:

```json
{
  "generation": 1,
  "customers": [
    {
      "id": "u1",
      "revision": 1,
      "file": "u1.json"
    }
  ]
}
```

The manifest file must contain one valid JSON value. Unknown fields and
additional JSON values cause validation to fail. A customer file must repeat
the referenced `id` and `revision` exactly.

### Customer rules and destinations

A customer needs at least one destination and one filter rule. Each rule has
an identifier, one canonical input event type, and either `all` or one named
destination. The supported canonical event types are:

- `input.block`
- `input.transaction`
- `input.rollback`
- `input.governance`
- `input.drep-registration`
- `input.drep-update`
- `input.drep-retirement`
- `price.threshold_crossed`
- `price.spread_crossed`

Optional `criteria` can contain arrays named `addresses`, `policies`,
`asset_fingerprints`, `pool_ids`, and `drep_ids`. Address, policy, and asset
criteria combine with AND. Pool and DRep identities combine with OR when both
appear. The matcher accepts pool criteria for block rules, all criteria for
transaction rules, address, pool, and DRep criteria for governance rules,
DRep criteria for DRep certificate rules, and no Cardano criteria for
rollback rules.

Add the optional `name` property to give a rule a label in notification text.
Adder falls back to the rule ID when `name` is empty. Notifications display at
most five matching names and append `+N more` when additional rules match.
Market rules use only the `market` object and require a Shai feed configuration;
do not combine market criteria with Cardano criteria. Supported pairs are
`ADA/USD`, `NIGHT/ADA`, `USDCx/ADA`, and `STRIKE/ADA`. Price threshold rules
accept `above` or `below`; spread rules accept only `above`. Use a positive
threshold with at most six decimal places. Spread rules accept `input_ada` of
`100`, `1000`, or `5000`, and limit the threshold to `100%`.

This example defines one price threshold and one spread threshold:

```json
{
  "id": "u1",
  "revision": 2,
  "destinations": [{"id": "alerts", "plugin": "webhook", "options": {"format": "slack"}}],
  "filters": [
    {
      "id": "ada-price",
      "name": "ADA price",
      "event_type": "price.threshold_crossed",
      "market": {"pair": "ADA/USD", "direction": "above", "threshold": "0.45"},
      "destination": "alerts"
    },
    {
      "id": "night-spread",
      "event_type": "price.spread_crossed",
      "market": {"pair": "NIGHT/ADA", "direction": "above", "threshold": "0.5", "input_ada": 1000},
      "destination": "alerts"
    }
  ]
}
```

This customer sends blocks and rollbacks to every destination and
transactions to the `local` destination:

```json
{
  "id": "u1",
  "revision": 1,
  "destinations": [
    {
      "id": "local",
      "plugin": "log",
      "options": {
        "path": "u1.events.jsonl",
        "format": "json"
      }
    }
  ],
  "filters": [
    {
      "id": "blocks",
      "event_type": "input.block",
      "destination": "all"
    },
    {
      "id": "transactions",
      "event_type": "input.transaction",
      "destination": "local"
    },
    {
      "id": "rollbacks",
      "event_type": "input.rollback",
      "destination": "all"
    }
  ]
}
```

Managed `log` destinations write trusted local JSON append files. The
basename must start with the owning customer ID followed by a period, and
Adder confines the opened file and verifies its regular-file identity. A
managed log destination cannot use an arbitrary path or stdout as a payload
destination.

### Webhook destinations and credentials

Webhook destinations use versioned references to restricted files for the URL
and optional basic authentication values:

```json
{
  "id": "alerts",
  "plugin": "webhook",
  "options": {
    "format": "adder"
  },
  "credentials": {
    "url": {
      "file": "u1-alert-url-v1.json",
      "version": 1
    }
  },
  "limit_group": "alerts.example.com",
  "interval_ms": 2000
}
```

The referenced credential file contains the owning customer, its credential
version, and the value:

```json
{
  "customer_id": "u1",
  "version": 1,
  "value": "https://alerts.example.com/incoming/SECRET"
}
```

Credential references are instance-owned, confined to the credentials
directory, and cannot be shared across customers. Adder does not allow the
contents of an applied reference version to change, even when the customer
revision advances. Publish a new version to rotate a credential. The operator
must restrict credential files in the same way as the operator token file.

### Public cloud JSON destinations

A cloud-managed customer JSON destination uses the `webhook` plugin with
`format: adder`. Omitting `format` selects `adder` by default. A non-loopback
cloud JSON destination must use a public DNS hostname with HTTPS on port `443`
without an entry in `--managed-allow-hosts`. Adder validates the hostname and
every address returned during connection setup. Adder rejects loopback,
private, reserved, internal, special-use, and otherwise denied addresses, and
the general webhook checks below also reject redirects.

File-based routes still require `--managed-allow-hosts`. This public-host
exception applies only to cloud JSON `adder` destinations; Slack, Discord, and
Telegram destinations continue to use their provider-specific host and
allowlist rules, and local test targets continue to use the explicit local
target exception.

Set `interval_ms` to at least `2000` for every non-loopback cloud JSON
destination.

Cloud JSON delivery sends one attempt per event. After five unsuccessful
responses without a success, Adder pauses that destination for five minutes;
Adder also pauses it for five minutes after HTTP `410`. HTTP `429` does not
count toward the five-failure threshold, and the shared-origin pause cannot
exceed one minute. The next eligible event tests recovery, and Adder does not
replay events missed while the destination is paused.

Adder validates webhook targets, credential bindings, formats, approved
hosts, local target exceptions, redirects, and provider quota groups. It
rejects redirects, environment proxies, private or reserved destination
addresses, DNS changes into denied addresses, `state-path`, TLS verification
bypass, and undeclared options. The `format` option accepts `adder`, `discord`,
`slack`, or `telegram`. `format=discord` requires an interval of at least two
seconds, and managed Slack destinations require at least `1000` ms between
requests.

### Public cloud JSON receivers

Cloud-managed `format=adder` JSON receivers can use a public hostname without
`--managed-allow-hosts`. They must use HTTPS on port `443`. Adder validates the
hostname and every resolved address; public destinations cannot resolve to
loopback, private, reserved, or internal-style targets. Redirects remain
forbidden. The `--managed-allow-local-targets` flag remains the explicit
exception for loopback tests.

File-based routes and provider-specific messaging webhooks continue to require
approved hosts. Non-loopback cloud JSON destinations require an
`interval_ms` of at least `2000`.

Managed Telegram destinations require a credential URL in this exact form:
`https://api.telegram.org/bot<TOKEN>/sendMessage?chat_id=<CHAT_ID>`. The URL
must contain exactly one `chat_id` and use HTTPS with `api.telegram.org`; use
literal loopback HTTP only for tests. Telegram destinations reject TLS
verification bypass and basic authentication username or password options.
Adder spaces managed Telegram requests at least three seconds apart per host,
honors the provider's `retry_after` value, and accepts a successful response
only when its JSON body contains `"ok": true`.

## ChainSync input resolution and transaction alerts

Configure `--input-chainsync-blockfrost-url` or
`plugins.input.chainsync.blockfrost-url` to resolve spending inputs through a
Blockfrost-compatible API. Set the base URL to a path ending in `/api/v0`.
Use HTTPS except for literal loopback HTTP in tests. Do not include credentials,
a query, or a fragment in the URL.

The Blockfrost resolver cannot run with `kupo-url`. When `KUPO_URL` supplies a
global Kupo endpoint, set the ChainSync `kupo-url` value explicitly to `""` to
select Blockfrost instead. Adder fetches each distinct referenced parent
transaction once and selects the outputs spent by the new transaction. Up to
four requests may run concurrently under a shared three-second timeout, and
each response has a `4 MiB` limit. Adder preserves the order of spending
inputs in the resolved data and accepts resolved data only when it contains
every requested input. If a lookup fails or the provider returns incomplete
data, Adder emits the transaction without resolved inputs. Adder skips input
resolution for invalid phase-2 transactions. Alerts then report direction as
unknown and can hide spend-only matches.

Slack, Discord, and Telegram transaction notifications include matching filter
names and direction or change information when spending inputs are available.
Address matching also considers stake addresses. Adder sends one notification
per destination. Notifications show at most five filter names followed by
`+N more`; the raw `adder` event JSON remains unchanged.

## Market alerts

Market alerts require `--shai-origin` or `ADDER_SHAI_ORIGIN`, a configured Shai
feed, and a ChainSync input on `mainnet`. Adder rejects market assignments for
workers on another ChainSync network or without a configured Shai feed. The
market feed uses mainnet data.

`price.threshold_crossed` reports a supported pair crossing its configured
threshold. `price.spread_crossed` reports a supported asset pair whose modeled
spread crosses its threshold for the configured trade size. Spread estimates
include pool fees and a fixed `5.28 ADA` execution and network cost.

## Authenticated configuration API

Every managed route, including status, health, and metrics, requires this
header:

```http
Authorization: Bearer <operator token>
```

Adder returns `401 Unauthorized` for a missing or invalid bearer token and
sets `WWW-Authenticate: Bearer`. Requests use the loaded token and read the
published files; reload requests do not accept replacement configuration
bodies.

| Request | Body | Result |
| --- | --- | --- |
| `POST /v1/config/reload` | `{"generation":2}` | Validates and prepares the complete manifest, then switches it at one dispatch boundary. Use this route for customer additions and removals. |
| `POST /v1/config/customers/{id}/reload` | `{"revision":2}` | Reloads one existing customer while the manifest roster remains unchanged. Other customers retain their applied revisions. |
| `GET /v1/config/status` | None | Returns observed and applied generations, customer revisions and cutovers, validation errors, destination state, counters, capabilities, and source state. |
| `GET /healthcheck` | None | Returns router readiness. Source connectivity and destination degradation remain separate status signals. |
| `GET /metrics` | None | Returns aggregate managed counters without customer or credential labels. |

The authenticated managed `/metrics` endpoint is separate from the ordinary
pipeline metrics described in the [metrics reference](/guides/adder/010-metrics/). The
ordinary output plugins and their normal configuration appear in the
[output integrations guide](/guides/adder/008-output-integrations/); managed mode does
not enable those adapters.

## Reload and cutover semantics

Adder serializes reloads and validates and stages the new configuration
before switching it. The default preparation deadline is 10 seconds. A
failed preparation leaves the existing configuration active and cleans up
staged plugins. Cleanup can take up to five seconds; unfinished cleanup stays
charged to the managed work budget and can produce a cleanup-pending error.

The full reload route requires the expected manifest `generation`. A targeted
reload requires the expected customer `revision`, an existing customer, and
an unchanged manifest roster. Stale generations and revisions, content
changes without an increment, identity mismatches, invalid files, and
resource reservations that exceed the limits fail the reload. Repeating
identical content at an applied generation or revision is idempotent. A
targeted reload can leave customer revisions mixed. A removed customer's
latest applied identity and revision remain reserved for the life of the
process; a restart clears that history.

A successful reload response includes `cutover_occurrence_id`. Adder assigns
monotonically increasing occurrence IDs to source events, including
rollbacks and repeated identical events. The value identifies the last source
occurrence assigned before the configuration switch. It can appear even when
no event arrives afterward, and an idempotent repeat returns the original
cutover value.

`cutover_occurrence_id` is not a drain acknowledgement, does not assert that
the revision handled an event, and does not confirm external delivery.
Events already admitted to a customer retain their configuration revision.
Removing a customer or destination, or rotating credentials, revokes the old
destination generation even when old revision events remain in a customer
queue. Already submitted work can have an uncertain outcome.

## Queue isolation, limits, and counters

Managed dispatch uses bounded per-customer and per-destination queues. Each
customer has one filter worker that preserves input order, while destination
workers operate independently. A slow customer does not consume another
customer's queue allowance. Overlapping rules coalesce into one submission
per occurrence and destination, with sorted matching rule IDs. Adder offers a
match immediately and does not use a periodic flush timer.

The default managed routing bounds are:

| Resource | Default |
| --- | ---: |
| Customers | `32` |
| Rules per customer | `32` |
| Destinations per customer | `8` |
| Active, staged, or retiring plugin instances | `512` |
| Input queue per customer | `256` items |
| Destination queue | `256` items |
| Event JSON representation | `1 MiB` |
| Accounted retained data per queue | `16 MiB` |
| Process-wide managed reservation budget | `512 MiB` |

Adder reserves queue capacity before a configuration switch. Each queue uses
a conservative charge of eight times the encoded event size plus fixed
overhead. Configuration objects, matched rule metadata, plugin channel
slots, decoded credentials, and retired configurations with queued events
also consume the process-wide budget. These are routing work bounds, not a
total process memory guarantee; Go runtime overhead, input plugin buffers, and transient
encoder allocations remain outside the guarantee.

A full queue drops the new item and increments that lane's drop counters. A
reload that cannot reserve resources fails before the switch. The managed
work budget also accounts for diagnostic metadata. Its asynchronous queue
holds at most 1,024 entries, with a lower limit for smaller process budgets;
`diagnostic_dropped` counts diagnostic overflow separately from event loss.

Status and process totals distinguish these counters:

| Counter | Meaning |
| --- | --- |
| `input_dropped` | Counts events that a customer lane rejects during admission. |
| `matched` | Counts rule matches per rule. |
| `destination_dropped` | Counts items that a destination queue rejects. |
| `submitted_to_plugin` | Counts items that a managed plugin channel accepts. |
| `plugin_errors` | Counts plugin processing errors. |
| `unknown_outcomes` | Submissions whose external result remains uncertain. |
| `canceled` | Counts work that revocation or shutdown cancels. |
| `diagnostic_dropped` | Counts metadata diagnostics that overflow the diagnostic queue. |
| `local_dropped` | Counts local match reports that capacity or the memory budget prevents Adder from retaining. |

Customer counters cover admission and matching. Destination counters cover
submissions and outcomes. Process totals retain counts from removed
destinations. Diagnostics use `component=managed.router` and include opaque
customer and rule IDs, revisions, and occurrence IDs, but never credentials
or event payloads.

## Delivery evidence, errors, and shutdown

Managed delivery is neither durable nor exactly once. The plugin channel
reports processing completion, not external delivery. The completion observer
handles one outstanding plugin event at a time and only observes that the
plugin finished processing. Plugin channel acceptance therefore never proves
that a provider accepted, stored, or delivered the event.

External outcomes remain unknown. For managed destinations other than public
cloud JSON, an accept-then-disconnect failure can cause a retry and a duplicate
send. HTTP and log write errors remain separate diagnostics. A destination that
fails or exhausts its active work budget remains degraded, while another
customer's destination continues independently.

HTTP attempts have a five-second deadline. Managed destination processing has
a 15-second active work budget, excluding time waiting for its shared quota.
For managed destinations other than public cloud JSON, webhook retries remain
bounded. A provider's `429` response and `Retry-After` value delay every
destination in the canonical target authority's shared limit group; another
origin progresses independently. The configured `interval_ms` sets the
minimum spacing between attempts, including retries. All destinations in one
authority group must use the same interval. Pending provider delays survive
route removal and interval changes at the configuration cutover. The pilot
supports authority-scoped quotas; an output that needs quotas shared across
distinct authorities requires a dedicated adapter.

Public cloud JSON destinations make one delivery attempt per event. A
destination enters a five-minute cooldown after five failures without a
success or after one HTTP `410`; HTTP `429` does not consume this failure
budget. A `Retry-After` response from a JSON receiver pauses its shared origin
for at most one minute. The next eligible event probes recovery, and the
system does not replay events missed during a pause.

Shutdown follows this sequence:

1. Stop source admission.
2. Drain admitted routing work for up to 20 seconds by default.
3. Cancel remaining work.
4. Join canceled workers for up to five additional seconds, or the shorter
   configured shutdown timeout.

An unfinished plugin returns a cleanup-pending error, retains its resource
reservations, and prevents the same router from restarting until its worker
finishes. Log files close only after their writer joins. Submitted operations
can remain uncertain even when plugin processing finishes. Readiness is false
during startup and shutdown. One degraded destination does not terminate
another customer's route or reconnect the input.

## Managed adapter capabilities

Managed mode restricts destinations to `log` and `webhook`:

| Adapter | Managed disposition |
| --- | --- |
| `log` | Enabled for trusted local JSON append files whose basename starts with the owning customer ID followed by a period. |
| `webhook` | Enabled for one target using `adder`, `discord`, `slack`, or `telegram` format, instance-owned credentials, confined transport, authority quota, and bounded retries. |
| `slack`, `telegram`, `discord`, `matrix`, `signal`, `push` | Managed mode still rejects standalone adapters because bot or server lifecycle, multi-target sending, or provider account quotas require a dedicated adapter. |
| `sns`, `sqs`, `pubsub`, `s3`, `kafka`, `nats`, `mqtt`, `rabbitmq`, `redis`, `postgres`, `clickhouse`, `elasticsearch` | Managed mode rejects these adapters because SDK or broker buffers, retries, endpoint discovery, credentials, and quota boundaries require a dedicated adapter. |
| `notify`, `notify-json` | Managed mode rejects these adapters because desktop and file side effects are not customer-isolated. |

The output registry alone does not make an adapter available in managed mode.
An adapter must define its lifecycle, allowed events, delivery to multiple destinations, retained
buffers, rate limits, credentials, target restrictions, and observable
outcomes before managed mode can enable it.

---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>