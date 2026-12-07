---
title: SPO Guide Overview
description: SPO Guide for Dingo Pools.
---

# Dingo Node

## This guide walks you through the steps required to set up a test pool on the Preview network using the Dingo Node. 

⚠️ The Dingo Node is a work in progress and is currently under heavy development, as such Dingo Block production is currently recommended for testnets only. 

> 📝 Note: See the Release Notes to see the recommended Network Compatibility chart.
> 
> ### Recommended Network Compatibility ⚠️
> 
> | Network             | Compatible |
> |---------------------|------------|
> | mainnet             | ⛔         |
> | preprod-testnet     | ✅         |
> | preview-testnet     | ✅         |
> | musashi             | ⛔         |
>
> ⚠️ The Musashi network was reset on 2026-12-03. No Dingo release supports the new network yet.

<br>

Getting a Dingo node registered and running on the Preview network takes 5 main steps.

- [x] 1. Dingo Node Setup and Configuration
- [x] 2. Generate Pool Keys
- [x] 3. Generate Payment and Stake Keys
- [x] 4. Register Your Stake Address
- [x] 5. Register Your Stake Pool

***

📝 This guide assumes you have hardened your server security. For information on hardening your Server <a href="https://www.coincashew.com/coins/overview-ada/guide-how-to-build-a-haskell-stakepool-node/part-i-installation/hardening-an-ubuntu-server" target="_blank">see Coincashew guide</a>  

<br>

⚠️ This guide also omits Air-Gapped setup and assumes you secured files as necessary.
