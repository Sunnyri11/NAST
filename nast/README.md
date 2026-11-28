# nast — build WebGL de Unity

Copia aquí el contenido del build WebGL de Unity 6 (File → Build Profiles → Web → Build):

```
nast/
├── index.html
├── Build/
└── TemplateData/
```

La página principal (`../index.html`) carga `nast/index.html` dentro de un iframe cuando el jugador pulsa **Jugar**
(mini pantalla o pantalla completa).

Notas de Unity:
- Project Settings → Player → Publishing Settings → **Compression Format: Disabled** (o Gzip con los encabezados correctos). GitHub Pages no envía `Content-Encoding` para `.br`/`.gz`, por lo que un build comprimido no cargará.
- Para que el canvas llene el iframe, usa la plantilla *Minimal* o ajusta el CSS del `index.html` del build a `width:100%; height:100%`.
