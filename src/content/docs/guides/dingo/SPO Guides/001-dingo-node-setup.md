---
title: Dingo Node Setup
description: SPO Guide for Dingo Pools - Dingo Node Setup and Configuration.
---

✅ This guide assumes a typical Linux setup. Please adjust commands and paths as needed.

***

<br>

### Step 1 - Create Working Directory
Create a directory for your pool files.

First export directory path to `.bashrc` by running:

```
echo 'export DINGO_HOME=~/dingo-testnet-preview' >> ~/.bashrc
source ~/.bashrc
```

Next create directory:

```
mkdir -p "$DINGO_HOME"
chmod go-w "$DINGO_HOME"
```

> 💡 Dingo keeps its socket in this directory and refuses to start if other users or your group can write to it.

<br> 

> ✅ You can verify by running:
> ```
> echo $DINGO_HOME
> ```

***

<br>

### Step 2 - Download Dingo Binary
<br>

Download the latest release from the <a href="https://github.com/blinklabs-io/dingo/releases" target="_blank">Dingo releases</a> page.

⚠️ Adjust the version and architecture to match your system.

```
cd $DINGO_HOME
 wget https://github.com/blinklabs-io/dingo/releases/download/v0.94.2/dingo-v0.94.2-linux-amd64.tar.gz -O - | tar -xz
```

<br>

✅ You can verify the binary version by running:

```
./dingo version
```

***

Move the Dingo binary to `/usr/local/bin/` so it is accessible system-wide.

<br>

Copy the binary:

```
sudo cp $DINGO_HOME/dingo /usr/local/bin/
```

<br>

> ✅ You can verify the binary was copied by running: 
> ```
> which dingo
> ```

***

<br>

### Step 3 - Download the Cardano-CLI Binary 

Download the Cardano-CLI binary and run the following command:

```
cd $DINGO_HOME
wget https://github.com/IntersectMBO/cardano-cli/releases/download/cardano-cli-11.2.3.1/cardano-cli-11.2.3.1-x86_64-linux.tar.gz -O - | tar -xz
```

> The Cardano-CLI latest releases repo can be found here: <a href="https://github.com/IntersectMBO/cardano-cli/releases" target="_blank">https://github.com/IntersectMBO/cardano-cli/releases</a> page.


***

<br>

Move `cardano-cli` to `/usr/local/bin` by running:

```
sudo mv cardano-cli-x86_64-linux /usr/local/bin/cardano-cli
```

<br>

✅ You can verify the `cardano-cli` version by running:

```
cardano-cli version
```

***

<br>

**Some of the CLI commands need the Shelley Genesis JSON file.** 

This example uses `$DINGO_HOME/config/`. The following command creates the directory and moves into it:
```
mkdir -p "$DINGO_HOME/config" && cd "$DINGO_HOME/config"
```

<br> 

To download the Shelley Genesis file, run:

```
wget https://book.play.dev.cardano.org/environments/preview/shelley-genesis.json
```

> 💡 Tip: Cardano Configuration Files can be found at <a href="https://book.play.dev.cardano.org/env-preview.html" target="_blank">https://book.play.dev.cardano.org/env-preview.html</a>

***

<br>

### Step 4 - Add Environment Variables

Open your bashrc:

```
nano ~/.bashrc
```

Add the environment variables:

```
export CARDANO_NODE_NETWORK_ID=2
export CARDANO_NODE_SOCKET_PATH="$DINGO_HOME/dingo.socket"
```

> 💡 Tip: 2 = Preview.

<br>

**Save and exit.**

Reload your bashrc:

```
source ~/.bashrc
```

***

> ✅ You can verify your environment variables by running:
> ```
> echo $CARDANO_NODE_NETWORK_ID
> ```
>
> ```
> echo $CARDANO_NODE_SOCKET_PATH
> ```

***

<br>

### Step 5 - Create dingo.yaml Configuration File

Dingo ships with embedded Cardano network configurations (genesis files and config.json) for preview, preprod, and mainnet. So you do not need to download them separately.

- First create needed directories:
```
sudo mkdir -p /etc/dingo
```

**Then create the `.dingo` directory:**

```
mkdir -p $DINGO_HOME/.dingo
```

- Then create `dingo.yaml` file:

> The `$DINGO_HOME` variable will automatically expand to your home directory path in the command provided below.

```
sudo bash -c "cat <<EOF > /etc/dingo/dingo.yaml
# Global data directory for both blob and metadata storage plugins.
# Can be overridden with CARDANO_DATABASE_PATH or --data-dir.
databasePath: \"$DINGO_HOME/.dingo\"

# Network
network: \"preview\"
relayPort: 3001
socketPath: \"$DINGO_HOME/dingo.socket\"

EOF"
```

You can view and check your `dingo.yaml` file by running:

```
sudo nano /etc/dingo/dingo.yaml
```

> 💡 Tip: Make sure port 3001 is open.
> ```
> sudo ufw allow 3001/tcp
> ```

***

<br>

### Step 6 - Create `dingo.service` Unit File

Create the systemd service file. ⚠️ Replace `YOUR_USER` with your Linux username (run `echo $USER` to confirm):

```
cat <<ENDFILE | sudo tee /etc/systemd/system/dingo.service > /dev/null
[Unit]
Description=Dingo Node
After=network-online.target

[Service]
Type=simple
Restart=on-failure
RestartSec=10
User=YOUR_USER
ExecStart=/usr/local/bin/dingo serve --config /etc/dingo/dingo.yaml
SyslogIdentifier=dingo
TimeoutStopSec=infinity

[Install]
WantedBy=multi-user.target
ENDFILE
```

> **Important:** The sample uses [`TimeoutStopSec=infinity`](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html#TimeoutStopSec=) so systemd waits for durable storage to close. If you set a finite timeout, allow Dingo's configured `shutdownTimeout` plus the time required to close durable storage. Shutdown may continue after Dingo's `shutdownTimeout` or a remote request deadline. Progress messages and overrun warnings are expected during this period. Only `SIGKILL` abandons a close.

***

✅ You can view and check your `dingo.service` file by running:

```
sudo nano /etc/systemd/system/dingo.service
```

***

<br>

### Step 7 - Enable and Start the Service

Enable the service to start on boot, then start it:

```
sudo systemctl daemon-reload
sudo systemctl enable dingo.service
sudo systemctl start dingo.service
```

***

<br>

### Step 8 - Check Status

✅ Verify the service is running:

```
sudo systemctl status dingo.service
```

To follow the logs in real time:

```
sudo journalctl -u dingo -f
```

To see recent logs if there is an error:

```
sudo journalctl -u dingo -n 50 --no-pager
```

***

<br>

#### Congratulations! Your Dingo node should now be syncing. <br><br> Make sure the node is fully synced before proceeding.

***

<br>

Run this command to see if the node is 100% synced.

> ```
> cardano-cli query tip
> ```

***


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
