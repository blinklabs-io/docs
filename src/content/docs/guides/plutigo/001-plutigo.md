---
title: plutigo
description: Work with Plutus data and scripts from Go using the pure-Go plutigo implementation.
---

An implementation of [Plutus](https://github.com/IntersectMBO/plutus) in pure Go.

This package aims to only support Untyped Plutus Core because that is all that is needed for a full node. The other stuff like Typed Plutus Core and Plutus IR is for Plinth.

## CEK evaluation limits

A cost model may set recurring machine step charges to zero. Validation rejects negative charges, and startup charges must remain non-negative.

`Machine.Run` uses `context.Background()` and cannot be canceled. For potentially non-terminating terms when recurring machine step charges are zero, use `Machine.RunContext` with a cancelable context that the caller controls to bound execution.



