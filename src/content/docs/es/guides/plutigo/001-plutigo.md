---
title: plutigo
description: Trabaja con datos y scripts de Plutus desde Go con plutigo, una implementación en Go puro.
---

Una implementación de [Plutus](https://github.com/IntersectMBO/plutus) en Go puro.

Este paquete tiene como objetivo admitir únicamente Untyped Plutus Core, ya que es todo lo que necesita un nodo completo. Otros componentes, como Typed Plutus Core y Plutus IR, están destinados a Plinth.

## Orientación de ejecución

Los cargos recurrentes de pasos de máquina pueden ser cero, pero los cargos negativos, incluidos los cargos iniciales, siguen siendo inválidos.

`Machine.Run` utiliza `context.Background()`, por lo que las llamadas al método no pueden cancelar la ejecución. Al evaluar términos que podrían no terminar cuando los cargos recurrentes de pasos de máquina sean cero, las llamadas deben utilizar `Machine.RunContext` con un contexto cancelable controlado por quien realiza la llamada para limitar la ejecución.
