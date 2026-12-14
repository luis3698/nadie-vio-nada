# Pruebas de modelos

Equipo: GTX 1060 6 GB, 16 GB de RAM, Ollama 0.40.22. Comando: `node tools/comparar-modelos.mjs <modelo>`.

| Modelo | Temas acertados | Por respuesta | Primera carga | Memoria de video |
|---|---|---|---|---|
| nemotron-3-nano:4b (inicial) | 10/12 | ~1 s | 45 s | ~4,1 GB |
| nemotron-3-nano:4b (instrucciones aclaradas) | 11/12 | ~1 s | — | ~4,1 GB |

La segunda fila se midió con las mismas 12 preguntas con las que se ajustaron las instrucciones, así que es optimista.

Observado: repite las pistas sin cambiar datos; cuando no tiene nada que contar improvisa, a veces sin sentido y una vez con una frase parecida a una confesión (de ahí `js/engines/guard.js`).

En una partida real, al reformular una pista a veces la cambiaba o la omitía. `guard.js` compara los datos y, si no coinciden, muestra la frase escrita por el código.

No se han probado otros modelos.
