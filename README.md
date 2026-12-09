# Mi día

App personal de Lucho: pendientes, recordatorios, hábitos, comidas, cripto (BTC) y el modo BES con las facturas a anular.

- Es una web estática (HTML + JS + CSS, sin build). Todo el código está en `src/`.
- Datos en Supabase.
- Publicada en Vercel, proyecto `lucho-mi-dia` → https://lucho-mi-dia.vercel.app
- Se instala como PWA (manifest.json + sw.js para los avisos push).

## Publicar cambios

Desde la carpeta `src/`:

```
vercel deploy --prod
```

También se puede publicar desde GitHub: el contenido de `src/` se sube a la rama `publicar` (con los archivos en la raíz) y se crea un deploy de producción en Vercel desde esa rama.

## Orden de las tarjetas

Manteniendo apretada una tarjeta (celu, tablet o compu) se puede mover dentro de su grupo. El orden se guarda en Supabase (tabla `mi_dia_orden`, funciones `mi_dia_orden_leer` y `mi_dia_orden_guardar`), así que es el mismo en todos los dispositivos.
