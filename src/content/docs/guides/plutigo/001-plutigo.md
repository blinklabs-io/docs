---
title: plutigo
description: Work with Plutus data and scripts from Go using the pure-Go plutigo implementation.
---

An implementation of [Plutus](https://github.com/IntersectMBO/plutus) in pure Go.

This package aims to only support Untyped Plutus Core because that is all that is needed for a full node. The other stuff like Typed Plutus Core and Plutus IR is for Plinth.

## CEK evaluation limits

Cost model validation accepts zero charges for recurring machine steps. Negative charges remain invalid, and startup charges must remain non-negative.

`Machine.Run` cannot be canceled because it uses `context.Background()`. When evaluating a potentially non-terminating term with zero recurring machine step charges, use `Machine.RunContext` with a caller-controlled cancelable context to bound execution.


