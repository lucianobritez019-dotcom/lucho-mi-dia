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
