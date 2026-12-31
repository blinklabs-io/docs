---
title: Últimas versiones
description: Notas de la versión de gOuroboros
---

## Las notas de versión de gOuroboros reúnen las últimas mejoras de rendimiento💪, nuevas funciones✨ y correcciones críticas🔧.

<br>

☑️ La lista siguiente permite ver las notas de la versión completas.

- Versión: v0.234.3 - *[Ver notas de la versión](../v0-234-3)*
  - Mejoró la decodificación y la clasificación de transacciones de Dijkstra, redujo el crecimiento de asignaciones para scripts nativos y agilizó el manejo de direcciones de conexión formateadas.
- Versión: v0.234.2 - *[Ver notas de la versión](../v0-234-2)*
  - Alineó la codificación de los parámetros de protocolo anteriores a Conway con el nodo de referencia, reforzó la validación de Plutus V4 al rechazar entradas de gasto y de referencia superpuestas, redujo la sobrecarga de asignaciones en las rutas compartidas de codificación CBOR y mantuvo la compatibilidad con las codificaciones de parámetros heredadas.
- Versión: v0.234.1 - *[Ver notas de la versión](../v0-234-1)*
  - Redujo las asignaciones al decodificar bloques de Dijkstra mediante punteros temporales y dimensionó el slice devuelto según la cantidad de transacciones decodificadas.
  - Mejoró `DijkstraTransaction.Consumed()` para devolver directamente el slice de entradas de nivel superior en transacciones válidas sin subtransacciones, devolver `nil` cuando el conjunto de entradas está vacío y conservar la concatenación y el orden anteriores cuando existen subtransacciones.
  - Optimizó `DijkstraTransaction.Produced()` para iterar directamente sobre las salidas de nivel superior y de las subtransacciones, omitir las salidas `nil` y conservar valores consecutivos de `OutputIndex` para cada lista de salidas. También evita un slice filtrado intermedio.
  - Corrigió `CCVotingRestrictionError` para conservar `VoterId` e incluir `Voter` con el tipo y el hash de la credencial. La validación rellena estos detalles para los IDs de acción nil y los votos de comité prohibidos, lo que permite a los consumidores reconstruir la codificación de `DisallowedVoters`.
- Versión: v0.234.0 - *[Ver notas de la versión](../v0-234-0)*
  - Mejoró la decodificación de transacciones de Dijkstra al reutilizar los campos del cuerpo decodificados, reduciendo los nuevos escaneos y las asignaciones mientras conserva el rechazo de claves de 32 bits no compatibles.
  - Redujo la sobrecarga de la validación de límites de bloques sin colecciones temporales de testigos; la iteración de un redeemer único de Conway se detiene después del primer elemento aunque un callback cambie el mapa.
  - Cambió el manejo de nil del ledger para normalizar valores de estado typed-nil y usar comprobaciones directas y `IsNilGovAction`; las llamadas directas y los wrappers typed-nil pueden recibir un rechazo diferente o provocar un panic.
  - Añadió las interfaces y builders de conversión `UtxorpcV1` y `UtxorpcV1Beta`, conservó la compatibilidad obsoleta de v1alpha y devuelve `ErrScriptNotRepresentable` para scripts nativos require-guard en V1 beta.
  - Rechazó cadenas de bytes CBOR de longitud indefinida en los campos afectados de Dijkstra, pero continúa aceptando arrays, mapas y cadenas de bytes en Plutus data y metadata.
- Versión: v0.233.2 - *[Ver notas de la versión](../v0-233-2)*
  - Mejoró la eficiencia del procesamiento al reducir las asignaciones durante la decodificación de bloques del libro mayor y conservar los resultados decodificados y el comportamiento de validación.
  - Conservó la decodificación tipada, las comprobaciones de campos obligatorios y cantidades, el salto estructural, los límites de anidación y el orden del primer error. Las pruebas de regresión protegen los límites de anidación de arrays y el primer error de cuerpos de transacción no válidos.
- Versión: v0.232.0 - *[Ver notas de la versión](../v0-232-0)*
  - Añadió conversiones de `ledger/utxorpcv1` de datos de Conway y Dijkstra a tipos Cardano de utxorpc.v1.
  - Mejoró la selección de líderes de Tachys al reducir las asignaciones y conservar el comportamiento de los límites de intervalo.
  - Corrigió la negociación nodo a nodo de la versión 16 para usar cuatro campos de forma predeterminada, mantener Peras desactivado y comenzar a anunciar Peras en la versión 17.
- Versión: v0.231.0 - *[Ver notas de la versión](../v0-231-0)*
- Versión: v0.230.1 - *[Ver notas de la versión](../v0-230-1)*
- Versión: v0.230.0 - *[Ver notas de la versión](../v0-230-0)*
- Versión: v0.229.0 - *[Ver notas de la versión](../v0-229-0)*
- Versión: v0.227.2 - *[Ver notas de la versión](../v0-227-2)*
- Versión: v0.227.1 - *[Ver notas de la versión](../v0-227-1)*
- Versión: v0.227.0 - *[Ver notas de la versión](../v0-227-0)*
- Versión: v0.226.0 - *[Ver notas de la versión](../v0-226-0)*
- Versión: v0.225.7 - *[Ver notas de la versión](../v0-225-7)*
- Versión: v0.225.6 - *[Ver notas de la versión](../v0-225-6)*
- Versión: v0.225.5 - *[Ver notas de la versión](../v0-225-5)*
- Versión: v0.225.4 - *[Ver notas de la versión](../v0-225-4)*
- Versión: v0.225.3 - *[Ver notas de la versión](../v0-225-3)*
- Versión: v0.225.0 - *[Ver notas de la versión](../v0-225-0)*
- Versión: v0.224.7 - *[Ver notas de la versión](../v0-224-7)*
- Versión: v0.224.6 - *[Ver notas de la versión](../v0-224-6)*
  - Añadió el callback de predecodificación para inspeccionar y rechazar bloques antes de la decodificación completa.
  - Rechazó las consultas `LocalStateQuery` de Shelley retiradas antes del procesamiento en el protocolo.
  - Limitó los metadatos enteros de UTxO RPC fuera de rango a `math.MaxInt64` o `math.MinInt64`.
  - Corrigió el formato de los errores de Blake2b para imprimir cada hash una sola vez.

- Versión: v0.224.4 - *[Ver notas de la versión](../v0-224-4)*
- Versión: v0.223.1 - *[Ver notas de la versión](../v0-223-1)*
- Versión: v0.222.0 - *[Ver notas de la versión](../v0-222-0)*
- Versión: v0.221.0 - *[Ver notas de la versión](../v0-221-0)*
- Versión: v0.220.2 - *[Ver notas de la versión](../v0-220-2)*
- Versión: v0.220.0 - *[Ver notas de la versión](../v0-220-0)*
- Versión: v0.219.0 - *[Ver notas de la versión](../v0-219-0)*
- Versión: v0.218.2 - *[Ver notas de la versión](../v0-218-2)*
- Versión: v0.218.0 - *[Ver notas de la versión](../v0-218-0)*
- Versión: v0.217.3 - *[Ver notas de la versión](../v0-217-3)*
- Versión: v0.217.2 - *[Ver notas de la versión](../v0-217-2)*
- Versión: v0.217.0 - *[Ver notas de la versión](../v0-217-0)*
- Versión: v0.216.5 - *[Ver notas de la versión](../v0-216-5)*
- Versión: v0.216.3 - *[Ver notas de la versión](../v0-216-3)*
- Versión: v0.216.1 - *[Ver notas de la versión](../v0-216-1)*
- Versión: v0.215.1 - *[Ver notas de la versión](../v0-215-1)*
- Versión: v0.215.0 - *[Ver notas de la versión](../v0-215-0)*
- Versión: v0.214.0 - *[Ver notas de la versión](../v0-214-0)*
- Versión: v0.213.11 - *[Ver notas de la versión](../v0-213-11)*
- Versión: v0.213.10 - *[Ver notas de la versión](../v0-213-10)*
- Versión: v0.213.9 - *[Ver notas de la versión](../v0-213-9)*
- Versión: v0.213.8 - *[Ver notas de la versión](../v0-213-8)*
- Versión: v0.213.7 - *[Ver notas de la versión](../v0-213-7)*
- Versión: v0.213.6 - *[Ver notas de la versión](../v0-213-6)*
- Versión: v0.213.5 - *[Ver notas de la versión](../v0-213-5)*
- Versión: v0.213.4 - *[Ver notas de la versión](../v0-213-4)*
- Versión: v0.213.3 - *[Ver notas de la versión](../v0-213-3)*
- Versión: v0.213.2 - *[Ver notas de la versión](../v0-213-2)*
- Versión: v0.213.1 - *[Ver notas de la versión](../v0-213-1)*
- Versión: v0.213.0 - *[Ver notas de la versión](../v0-213-0)*
- Versión: v0.212.6 - *[Ver notas de la versión](../v0-212-6)*
- Versión: v0.212.5 - *[Ver notas de la versión](../v0-212-5)*
- Versión: v0.212.4 - *[Ver notas de la versión](../v0-212-4)*
- Versión: v0.212.3 - *[Ver notas de la versión](../v0-212-3)*
- Versión: v0.212.2 - *[Ver notas de la versión](../v0-212-2)*
- Versión: v0.212.1 - *[Ver notas de la versión](../v0-212-1)*
- Versión: v0.212.0 - *[Ver notas de la versión](../v0-212-0)*
- Versión: v0.211.0 - *[Ver notas de la versión](../v0-211-0)*
- Versión: v0.210.0 - *[Ver notas de la versión](../v0-210-0)*
- Versión: v0.209.1 - *[Ver notas de la versión](../v0-209-1)*
- Versión: v0.209.0 - *[Ver notas de la versión](../v0-209-0)*
- Versión: v0.208.5 - *[Ver notas de la versión](../v0-208-5)*
- Versión: v0.208.4 - *[Ver notas de la versión](../v0-208-4)*
- Versión: v0.208.3 - *[Ver notas de la versión](../v0-208-3)*
- Versión: v0.208.2 - *[Ver notas de la versión](../v0-208-2)*
- Versión: v0.208.1 - *[Ver notas de la versión](../v0-208-1)*
- Versión: v0.208.0 - *[Ver notas de la versión](../v0-208-0)*
- Versión: v0.207.5 - *[Ver notas de la versión](../v0-207-5)*
- Versión: v0.207.4 - *[Ver notas de la versión](../v0-207-4)*
- Versión: v0.207.3 - *[Ver notas de la versión](../v0-207-3)*
- Versión: v0.207.2 - *[Ver notas de la versión](../v0-207-2)*
- Versión: v0.207.1 - *[Ver notas de la versión](../v0-207-1)*
- Versión: v0.207.0 - *[Ver notas de la versión](../v0-207-0)*
- Versión: v0.206.2 - *[Ver notas de la versión](../v0-206-2)*
- Versión: v0.206.1 - *[Ver notas de la versión](../v0-206-1)*
- Versión: v0.206.0 - *[Ver notas de la versión](../v0-206-0)*
- Versión: v0.205.7 - *[Ver notas de la versión](../v0-205-7)*
- Versión: v0.205.6 - *[Ver notas de la versión](../v0-205-6)*
- Versión: v0.205.5 - *[Ver notas de la versión](../v0-205-5)*
- Versión: v0.205.4 - *[Ver notas de la versión](../v0-205-4)*
- Versión: v0.205.3 - *[Ver notas de la versión](../v0-205-3)*
- Versión: v0.205.2 - *[Ver notas de la versión](../v0-205-2)*
- Versión: v0.205.1 - *[Ver notas de la versión](../v0-205-1)*
- Versión: v0.205.0 - *[Ver notas de la versión](../v0-205-0)*
- Versión: v0.204.7 - *[Ver notas de la versión](../v0-204-7)*
- Versión: v0.204.6 - *[Ver notas de la versión](../v0-204-6)*
- Versión: v0.204.5 - *[Ver notas de la versión](../v0-204-5)*
- Versión: v0.204.4 - *[Ver notas de la versión](../v0-204-4)*
- Versión: v0.204.3 - *[Ver notas de la versión](../v0-204-3)*
- Versión: v0.204.2 - *[Ver notas de la versión](../v0-204-2)*
- Versión: v0.204.1 - *[Ver notas de la versión](../v0-204-1)*
- Versión: v0.204.0 - *[Ver notas de la versión](../v0-204-0)*
- Versión: v0.203.0 - *[Ver notas de la versión](../v0-203-0)*
- Versión: v0.202.10 - *[Ver notas de la versión](../v0-202-10)*
- Versión: v0.202.9 - *[Ver notas de la versión](../v0-202-9)*
- Versión: v0.202.8 - *[Ver notas de la versión](../v0-202-8)*
- Versión: v0.202.7 - *[Ver notas de la versión](../v0-202-7)*
- Versión: v0.202.6 - *[Ver notas de la versión](../v0-202-6)*
- Versión: v0.202.5 - *[Ver notas de la versión](../v0-202-5)*
- Versión: v0.202.4 - *[Ver notas de la versión](../v0-202-4)*
- Versión: v0.202.3 - *[Ver notas de la versión](../v0-202-3)*
- Versión: v0.202.2 - *[Ver notas de la versión](../v0-202-2)*
- Versión: v0.202.1 - *[Ver notas de la versión](../v0-202-1)*
- Versión: v0.202.0 - *[Ver notas de la versión](../v0-202-0)*
- Versión: v0.201.1 - *[Ver notas de la versión](../v0-201-1)*
- Versión: v0.201.0 - *[Ver notas de la versión](../v0-201-0)*
- Versión: v0.200.0 - *[Ver notas de la versión](../v0-200-0)*
- Versión: v0.199.0 - *[Ver notas de la versión](../v0-199-0)*
- Versión: v0.198.0 - *[Ver notas de la versión](../v0-198-0)*
- Versión: v0.197.0 - *[Ver notas de la versión](../v0-197-0)*
- Versión: v0.196.0 - *[Ver notas de la versión](../v0-196-0)*
- Versión: v0.195.0 - *[Ver notas de la versión](../v0-195-0)*
- Versión: v0.194.0 - *[Ver notas de la versión](../v0-194-0)*
- Versión: v0.193.3 - *[Ver notas de la versión](../v0-193-3)*
- Versión: v0.193.2 - *[Ver notas de la versión](../v0-193-2)*
- Versión: v0.193.1 - *[Ver notas de la versión](../v0-193-1)*
- Versión: v0.193.0 - *[Ver notas de la versión](../v0-193-0)*
- Versión: v0.192.1 - *[Ver notas de la versión](../v0-192-1)*
- Versión: v0.192.0 - *[Ver notas de la versión](../v0-192-0)*
- Versión: v0.191.3 - *[Ver notas de la versión](../v0-191-3)*
- Versión: v0.191.2 - *[Ver notas de la versión](../v0-191-2)*
- Versión: v0.191.1 - *[Ver notas de la versión](../v0-191-1)*
- Versión: v0.191.0 - *[Ver notas de la versión](../v0-191-0)*
- Versión: v0.190.0 - *[Ver notas de la versión](../v0-190-0)*
- Versión: v0.189.5 - *[Ver notas de la versión](../v0-189-5)*
- Versión: v0.189.4 - *[Ver notas de la versión](../v0-189-4)*
- Versión: v0.189.3 - *[Ver notas de la versión](../v0-189-3)*
- Versión: v0.189.2 - *[Ver notas de la versión](../v0-189-2)*
- Versión: v0.189.1 - *[Ver notas de la versión](../v0-189-1)*
- Versión: v0.189.0 - *[Ver notas de la versión](../v0-189-0)*
- Versión: v0.188.1 - *[Ver notas de la versión](../v0-188-1)*
- Versión: v0.188.0 - *[Ver notas de la versión](../v0-188-0)*
- Versión: v0.187.4 - *[Ver notas de la versión](../v0-187-4)*
- Versión: v0.187.3 - *[Ver notas de la versión](../v0-187-3)*
- Versión: v0.187.1 - *[Ver notas de la versión](../v0-187-1)*
- Versión: v0.187.0 - *[Ver notas de la versión](../v0-187-0)*
- Versión: v0.186.3 - *[Ver notas de la versión](../v0-186-3)*
- Versión: v0.186.2 - *[Ver notas de la versión](../v0-186-2)*
- Versión: v0.183.0 - *[Ver notas de la versión](../v0-183-0)*
- Versión: v0.182.0 - *[Ver notas de la versión](../v0-182-0)*
- Versión: v0.181.0 - *[Ver notas de la versión](../v0-181-0)*
- Versión: v0.180.1 - *[Ver notas de la versión](../v0-180-1)*
- Versión: v0.180.0 - *[Ver notas de la versión](../v0-180-0)*
- Versión: v0.179.0 - *[Ver notas de la versión](../v0-179-0)*
- Versión: v0.178.0 - *[Ver notas de la versión](../v0-178-0)*
- Versión: v0.171.0 - *[Ver notas de la versión](../v0-171-0)*
- Versión: v0.170.1 - *[Ver notas de la versión](../v0-170-1)*


---

<!-- doc-holiday-watermark -->
<p align="center">
  <a href="https://doc.holiday">
    <img alt="Doc Holiday logo" src="https://doc.holiday/assets/docs-by-doc-holiday.png" width="200">
  </a>
</p>
<p align="center">Docs authored by <a href="https://doc.holiday">Doc Holiday</a></p>
