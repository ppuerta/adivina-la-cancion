# Adivina la canción

Juego musical para el móvil: suena un trozo, adivináis el año y pulsáis **Revelar**. Las canciones suenan con el reproductor de YouTube; aquí no se guarda ningún audio.

## Publicarlo

En GitHub: **Settings → Pages → Deploy from a branch → `main` / `(root)`**.

Para probarlo en el ordenador: `python3 -m http.server` y abrir `http://localhost:8000`.

## Añadir canciones

Cada lista es un archivo de `listas/` con una canción por línea:

```json
{"artista": "Pont Aeri", "titulo": "Flying Free", "anio": 1999, "youtube": "0wUREhUXADI", "inicio": 201, "electronica": true}
```

- `youtube`: lo que va detrás de `v=` en la dirección del vídeo.
- `inicio`: segundo en el que empieza a sonar.

## Añadir una lista

1. Crea `listas/mi-lista.json` con el mismo formato.
2. Añádela a `listas/indice.json`; saldrá sola en el selector.

`"solo": "electronica"` en el índice crea una lista con solo las canciones que tienen ese campo en `true`.

## Comprobar

`python3 herramientas/comprobar.py` avisa de datos mal puestos y de vídeos que ya no se pueden usar.
