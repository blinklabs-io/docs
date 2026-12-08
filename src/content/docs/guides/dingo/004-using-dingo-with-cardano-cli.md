---
title: Using Dingo with Cardano CLI
description: Dingo - How to use Dingo with Cardano CLI.
---

Dingo is a Cardano blockchain node written in Go which actively participates in network communications on the Cardano blockchain using the Ouroboros Network Node-to-Node family of mini-protocols.

⚠️ Dingo is a work in progress and is currently under heavy development

<br>

***

This guide downloads and runs the Cardano CLI binary, then shows several Cardano CLI commands against a Dingo node.

<br>

> ✅ This guide assumes you have already downloaded Dingo and synced the blockchain. If not, see the [Quick Start](../002-quick-start-overview) guide.

***

<br>

## Step 1 - Download the latest Cardano CLI binary 

First, go to the Cardano CLI repo <a href="https://github.com/IntersectMBO/cardano-cli/releases" target="_blank">https://github.com/IntersectMBO/cardano-cli/releases</a> page.

You can either download the binary and move the file to your preferred location or... 

<br>

Copy the download URL for the latest Cardano CLI binary and run the following command:

<br>

⚠️ This example places the `cardano-cli` binary in the `~/dingo` directory. Adjust the link path to the correct path for the version you want to download. 

```
cd ~/dingo
wget https://github.com/IntersectMBO/cardano-cli/releases/download/cardano-cli-11.0.0.0/cardano-cli-11.0.0.0-x86_64-linux.tar.gz -O - | tar -xz
```

***

<br>

## Step 2 - Rename the Cardano CLI Binary and Set Execute Permissions 

To make the file executable run the following command:

```
chmod +x cardano-cli-x86_64-linux
```

<br>

Rename the binary to `cardano-cli` and move it to `/usr/local/bin/`:

⚠️ Adjust the file path and file name if needed. 

```
sudo mv cardano-cli-x86_64-linux /usr/local/bin/cardano-cli
```

***

<br>

#### Congratulations! You can now use cardano-cli to communicate with your Dingo node.

<br>

## Step 3 - Run  Cardano CLI Command to Query Tip
Run a first Cardano CLI command to query the tip of the Preview network through the Dingo node.  

Run the following command to query the tip:

```
./cardano-cli query tip \
--testnet-magic 2 \
--socket-path dingo.socket
```
> ⚠️ Please note: The `--socket-path` shown above assumes you downloaded cardano-cli into your `~/dingo` directory. If you installed cardano-cli elsewhere, adjust the path accordingly. You can use `realpath dingo.socket` to determine the absolute path to `dingo.socket`.

![dingo-query-tip](/dingo-query-tip.png)

### Query Governance State

Query the current governance state of the Preview network through the Dingo node-to-client socket:

```
./cardano-cli query gov-state \
  --testnet-magic 2 \
  --socket-path dingo.socket
```

Dingo answers this query only for the current chain tip; it does not return governance state for a historical or otherwise non-current pinned point. Dingo may refuse to answer while governance actions remain pending, including actions pending at epoch start, or while required epoch-boundary governance data is unavailable.


***

<br>

## Step 4 - Using Environment Variables (Optional)
Instead of specifying the Cardano network and node socket each time you run a cardano-cli command, you can use environment variables.

<br>

### Setting Environment Variables for Current Session (Option 1)

Run the following commands to export the variable for your current session.

Socket Path:

```
export CARDANO_NODE_SOCKET_PATH=~/dingo/dingo.socket
```

Node Network:

```
export CARDANO_NODE_NETWORK_ID=2
```

<br>

### Setting Environment Variables Permanently (Option 2)
To make an environment variable persistent across sessions, you need to add it to your shell's configuration file.

Socket Path:

```
echo export CARDANO_NODE_SOCKET_PATH=~/dingo/dingo.socket >> ~/.bashrc
```

Node Network:

```
echo export CARDANO_NODE_NETWORK_ID=2 >> ~/.bashrc
```

***

<br>

> 💡 Tip: Below are the current Network IDs
> ```
> # SanchoNet testnet
> export CARDANO_NODE_NETWORK_ID=4
>
> # Preview testnet
> export CARDANO_NODE_NETWORK_ID=2
>
> # Pre-production testnet
> export CARDANO_NODE_NETWORK_ID=1
>
> # Mainnet
> export CARDANO_NODE_NETWORK_ID=mainnet
> ```

***

<br>

### Congratulations! You are now ready to use your Dingo node with the Cardano CLI!
Learn more about the Cardano CLI at [https://developers.cardano.org](https://developers.cardano.org/docs/get-started/cli-operations/basic-operations/get-started/)


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
