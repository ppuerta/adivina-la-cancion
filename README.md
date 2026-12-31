# Adivina la canción

Juego musical para el móvil: suena un trozo, adivináis el año y pulsáis **Revelar**. Las canciones suenan con el reproductor de YouTube; aquí no se guarda ningún audio.

## Publicarlo

En GitHub: **Settings → Pages → Deploy from a branch → `main` / `(root)`**.

Para probarlo en el ordenador: `python3 -m http.server` y abrir `http://localhost:8000`.

## Añadir canciones

Cada lista es un archivo de `listas/` con una canción por línea:

```json
{"artista": "Pont Aeri", "titulo": "Flying Free", "anio": 1999, "youtube": "0wUREhUXADI", "inicio": 201, "otros": {"ID_DE_OTRO_VIDEO": 201}}
```

- `youtube`: lo que va detrás de `v=` en la dirección del vídeo.
- `inicio`: segundo en el que empieza a sonar.
- `otros`: otros vídeos de la misma canción, con su segundo de inicio. Se usan si YouTube no deja poner el principal. Puede ir vacío: `{}`.

## Añadir una lista

1. Crea `listas/mi-lista.json` con el mismo formato.
2. Añádela a `listas/indice.json`; saldrá sola en el selector.

## Comprobar

`python3 herramientas/comprobar.py` avisa de datos mal puestos y de vídeos que ya no se pueden usar.

Algunos vídeos solo están bloqueados en ciertos países. Para verlos, abre `probar.html` en la web publicada desde el dispositivo con el que jugáis: prueba todas las canciones y dice cuáles fallan.
