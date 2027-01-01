---
title: Dingo plugin distribution and management
description: Install, inspect, verify, update, and remove signed external Dingo plugins.
---

This guide describes the supported workflow for managing external Dingo plugins. Dingo distributes these separate executables as signed OCI artifacts. The `dingo plugin` commands install and manage them, and `plugins.lock` records exactly what the node may run.

## Install a plugin

Use a tagged or digest reference:

```sh
dingo plugin install ghcr.io/blinklabs-io/dingo-plugin-<name>:v0.1.0
dingo plugin install ghcr.io/blinklabs-io/dingo-plugin-<name>@sha256:<digest>
```

The reference must include a tag or digest. The command does not assume an implicit `latest` tag.

The installation workflow performs these operations:

1. Resolve a tag to the digest of the release's signed OCI image index.
2. Find the Sigstore bundle stored with that digest in the registry. Accept the release only when the bundle attests the digest and a trusted identity signed it. Refuse an unsigned or untrusted release without writing anything.
3. Fetch and unpack the build for the host's `os/arch`. Check every blob against its digest so the signed index covers the unpacked files.
4. Display the plugin, signer, capabilities, and requested permissions. Confirm the installation before it continues.
5. Install the plugin under `<dir>/<name>/<digest>/` and record it in `plugins.lock`. Remove earlier releases of the same plugin.

For a `vX.Y.Z` tag, the signed manifest must name the same version. Dingo rejects a mismatch between the tag and manifest version before installation. Dingo does not apply this tag/version check to digest references or tags that do not use the `vX.Y.Z` format, such as `latest`.

Use `--yes` to approve the displayed permissions without an interactive prompt. Non interactive installations require this flag.

Use `--platform os/arch` to install the build for another platform:

```sh
dingo plugin install ghcr.io/blinklabs-io/dingo-plugin-<name>:v0.1.0 --platform linux/arm64 --yes
```

The selected release must publish a build for the requested platform. Dingo cannot run a plugin installed for another platform on the current host.

Dingo accesses registries anonymously. Dingo does not support private registries.

## List installed plugins

```sh
dingo plugin list
```

The command lists locked plugins and reports whether the installed files match the lock:

- `ok`: the installed files match the lock.
- `mismatch`: an installed file or its expected location does not match the lock.
- `missing`: the locked release is not present on disk.
- `unlocked`: a plugin directory exists that the lock does not name.

## Remove a plugin

```sh
dingo plugin remove <name>
```

The command deletes the named plugin and its entry in `plugins.lock`.

## Verify plugins

```sh
dingo plugin verify [name]
dingo plugin verify [name] --online
```

With a name, the command verifies that plugin. Without a name, it verifies every locked plugin. Offline verification checks the installed files against `plugins.lock`, which uses the same file checks that the node performs during startup.

The `--online` flag also fetches the locked digest, verifies its signature again, and confirms that the installed files match the signed release. Online verification uses the platform recorded in the lock.

## Update plugins

```sh
dingo plugin update [name]
dingo plugin update [name] --to <tag>
```

With a name, the command updates that plugin. Without a name, it updates every locked plugin. Without `--to`, Dingo does not offer a candidate with a version older than the installed version when that version uses the strict `vX.Y.Z` format. Dingo selects the highest eligible `vX.Y.Z` tag. If the installed version does not use the strict `vX.Y.Z` format, Dingo cannot order it automatically and refuses the update. Use `--to <tag>` to select a specific tag, including an older release to intentionally downgrade.

The new release must have a signature from a trusted identity. When an update requests permissions beyond the permissions already granted, the command displays the expanded request and requires approval again. Otherwise, the new release receives the permissions it declares within the earlier grant.

Updates use the platform recorded in `plugins.lock`.

## Configure signature trust

By default, Dingo accepts only the Blink Labs release signing identity:

- Workflow: `release.yml` in `blinklabs-io/dingo-plugins`
- Tag: `vX.Y.Z`
- Certificate issuer: GitHub Actions OIDC

Configure `pluginStore.trust` to accept a different release workflow, such as one used by a fork. Each configured identity specifies an issuer and a pattern that the certificate subject must match in full.

Signature checks require the Sigstore trusted root. Dingo fetches the public good root over TUF by default, which requires network access. Set `pluginStore.trust.trustedRoot` to a local `trusted_root.json` file for offline signature verification.

## Understand `plugins.lock`

`plugins.lock` uses JSON and defaults to `<dir>/plugins.lock`. The `dingo plugin` commands write the file. Each plugin entry pins:

- The repository and release version
- The target platform
- The signed OCI index digest
- The SHA 256 hash of the installed executable
- The SHA 256 hash of `manifest.json`
- The permissions granted to the plugin

Commit the file safely. Commands that change it hold an exclusive lock on `plugins.lock.guard` beside the lock file, so concurrent installs cannot overwrite each other's entries.

The node resolves each plugin executable only from the lock. During startup, and during `dingo plugin verify`, the node checks all of the following before it runs a plugin:

- The lock contains the plugin.
- The path `<dir>/<name>/<digest>/` exists and contains regular files rather than symlinks.
- The executable and `manifest.json` hashes match the lock.
- The files are not writable by the group or other users.
- Every directory from the release directory to the filesystem root belongs to the current user or `root`, and the group or other users cannot write to it unless it has the sticky bit on Unix systems.
- The checks cover both directory chains when the store directory uses a symlink.

These checks prevent another user from swapping the verified executable. A failed check stops the node before the plugin runs. An unreadable or unrecognised lock is an error; Dingo does not treat it as an empty lock.

Select an installed plugin by its locked name in the capability configuration. External providers currently run for the backup capability:

```yaml
plugins:
  storage:
    backup:
      provider: <name>
```

Do not set `command` or `permissions` for a locked plugin selection. The lock supplies both values, and Dingo refuses overrides that could bypass the lock. Dingo checks the lock for every plugin selection, regardless of its capability.

Dingo refuses an external provider that sets its own `command` or `permissions` without a lock entry unless `pluginStore.allowDev` enables development behavior.

The plugin manifest declares the maximum permissions a plugin may hold. The lock records the granted permissions, which include all permissions declared by the manifest unless the lock narrows them. A grant beyond the manifest causes startup to fail. Dingo passes the grant to the plugin but does not sandbox the plugin process.

## Run a development plugin

**Development only:** enable local providers explicitly with `pluginStore.allowDev` and use a `file://` provider:

```yaml
pluginStore:
  allowDev: true
plugins:
  storage:
    backup:
      provider: file:///home/me/src/my-plugin/dingo-plugin-myplugin
```

A `file://` provider runs a local executable without installation, signature verification, or a lock entry. Dingo enables it only when the configuration sets `pluginStore.allowDev` or `--plugin-allow-dev`. Dingo logs a warning at startup and derives the plugin name from the file name after removing the `dingo-plugin-` prefix. For example, the executable above uses `myplugin` as its name and a backup destination URI uses the `myplugin://bucket/prefix` scheme.

Do not enable development providers in production.

## Configure the plugin store

The following settings control the plugin store and its trust policy:

| Setting | Flag | Environment | Default |
| --- | --- | --- | --- |
| `pluginStore.dir` | `--plugin-dir` | `DINGO_PLUGIN_STORE_DIR` | `.dingo-plugins` |
| `pluginStore.lockFile` | `--plugin-lock-file` | `DINGO_PLUGIN_STORE_LOCK_FILE` | `<dir>/plugins.lock` |
| `pluginStore.allowDev` | `--plugin-allow-dev` | `DINGO_PLUGIN_STORE_ALLOW_DEV` | `false` |
| `pluginStore.trust.trustedRoot` | `--plugin-trusted-root` | `DINGO_PLUGIN_STORE_TRUSTED_ROOT` | public-good root over TUF |
| `pluginStore.trust.identities` | YAML only |  | Blink Labs release workflow |

The `pluginStore.trust.identities` setting has no command line flag or environment variable. See `dingo.yaml.example` for the complete YAML block.

---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
