#!/usr/bin/env python3
"""Comprueba las listas: campos, repetidas y que cada vídeo exista y se pueda insertar.

Uso: python3 herramientas/comprobar.py [--sin-red]
"""
import json
import pathlib
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

LISTAS = pathlib.Path(__file__).resolve().parent.parent / "listas"
CAMPOS = {"artista": str, "titulo": str, "anio": int, "youtube": str, "inicio": int, "electronica": bool}


def video(yt):
    url = "https://www.youtube.com/oembed?" + urllib.parse.urlencode(
        {"format": "json", "url": "https://www.youtube.com/watch?v=" + yt})
    try:
        return urllib.request.urlopen(url, timeout=20).status
    except urllib.error.HTTPError as e:
        return e.code
    except OSError as e:
        return str(e)


def main():
    fallos = []
    for archivo in sorted({l["archivo"] for l in json.loads((LISTAS / "indice.json").read_text("utf-8"))}):
        canciones = json.loads((LISTAS / archivo).read_text("utf-8"))["canciones"]
        vistos = set()
        for c in canciones:
            quien = f"{archivo}: {c.get('artista')} - {c.get('titulo')}"
            for campo, tipo in CAMPOS.items():
                if type(c.get(campo)) is not tipo:
                    fallos.append(f"{quien}: falta o está mal «{campo}»")
            if not re.fullmatch(r"[\w-]{11}", str(c.get("youtube"))):
                fallos.append(f"{quien}: id de YouTube no válido")
            if c.get("youtube") in vistos:
                fallos.append(f"{quien}: repetida")
            vistos.add(c.get("youtube"))
        if "--sin-red" not in sys.argv:
            with ThreadPoolExecutor(6) as e:
                for c, estado in zip(canciones, e.map(lambda c: video(c["youtube"]), canciones)):
                    if estado != 200:
                        fallos.append(f"{archivo}: {c['artista']} - {c['titulo']}: vídeo no disponible ({estado})")
        print(f"{archivo}: {len(canciones)} canciones")
    print("\n".join(fallos) or "Todo bien")
    return bool(fallos)


if __name__ == "__main__":
    sys.exit(main())
