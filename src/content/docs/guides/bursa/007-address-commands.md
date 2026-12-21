---
title: Address Command Line Guide
description: Bursa Command Line Guide for Working with Cardano Addresses.
---

<a name="address"></a>

Bursa Command Line Guide for Working with Cardano Addresses.

## Address
Bursa can be used to generate Cardano wallet addresses from a payment verification key through the `build` command. Bursa can also be used to parse out addresses and display its components using `info`.

> **Bursa supports all CIP-0019 address types:**
> - Base addresses (payment + stake credentials)
> - Enterprise addresses (payment only)
> - Pointer addresses (payment + stake pointer)
> - Reward addresses (stake only)
> - Byron/Bootstrap addresses (legacy) 

#### Address Build
Bursa accepts `mainnet`, `preprod`, `preview`, `musashi`, and `dijkstra` as network values. The affected API requests (`POST /api/script/create`, `POST /api/script/address`, and `POST /api/address/build`) accept `musashi` and `dijkstra` but reject `testnet` with an HTTP 400 validation failure.
- Base addresses (payment + stake credentials)
```
./bursa address build --payment-key payment.vkey --stake-key stake.vkey --network mainnet
```

- Enterprise addresses (payment only)
Enterprise addresses contain only a payment credential and no stake credential.
They are useful for simple payments without staking delegation. 

```
./bursa address build --payment-key payment.vkey --network mainnet --type enterprise
```

- Reward addresses (stake only)
```
./bursa address build --stake-key stake.vkey --network mainnet --type reward
```

> **Verification key input:** Supply `--payment-key` with a payment verification key envelope file, such as `payment.vkey`, and `--stake-key` with a stake verification key envelope file, such as `stake.vkey`. The affected address commands reject bare bech32 or hex key values and envelopes for another role.

#### Address Info
We can use the `address info` command to display information about a Cardano address. 
Credentials are displayed in both bech32 and hex formats. 

- Base Address Example:
```
./bursa address info addr1qx2fxv2umyhttkxyxp8x0dlpdt3k6cwng5pxj3jhsydzer...
  ```

- Stake Address Example:
```
./bursa address info stake1uy9ggsc9qls4pu46g9...
```

***

Explore other Bursa Commands

> **Bursa Command Categories**
> 1. [wallet](../003-commands) &nbsp; - Commands for generating wallet and the files needed to manage a Cardano wallet
> 2. [api](../003-commands)  &emsp;&nbsp;&nbsp; - Commands for running API
> 3. [kes-agent](../003-commands#kes-agent) &emsp;&nbsp; - Commands for working with KES agent
> 4. [cert](../004-cert-commands)   &emsp;&nbsp; - Commands for generating various Cardano certificates
> 5. [hash](../005-hash-commands)  &nbsp;&nbsp;&nbsp; - Commands for generating cryptographic hashes used in Cardano
> 6. [script](../006-script-commands) &nbsp;&nbsp; - Commands for multi-signature operations
> 7. [address](#address) - Commands for working with Cardano addresses
> 8. [key](../008-key-commands)  &emsp;&nbsp;&nbsp; - Commands for deriving individual keys from a mnemonic
> 9. [tx](../003-commands#tx) - Offline transaction operations
> 10. [sign](../003-commands#sign) - CIP-8/CIP-30 message signing and verification
> 11. [signer](../003-commands#signer) - Remote signing service

***


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
