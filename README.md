# El Juego del Dinero · División Metro Sur

Taller de inversiones basado en *La psicología del dinero*.

- `index.html` — lo que abre cada Director en su celular: entra al juego con apodo y emoji, y llena **Mi Balance**.
- `pantalla.html` — pantalla del facilitador para proyectar: crea la sala, muestra el QR, revela cada año y el ranking.

## Privacidad
Firebase guarda **solo el juego** (apodo, emoji y decisiones con dinero ficticio).
**Mi Balance nunca sale del celular**: se guarda en el navegador de cada persona (localStorage) y no se envía a ningún servidor.

## Configuración
1. Pega la configuración web de Firebase en `firebase-config.js`.
2. En Firebase: Authentication → Anónimo habilitado; Firestore creado; pega `firestore.rules` en Firestore → Reglas → Publicar.
3. Publica con GitHub Pages (Settings → Pages → rama `main`, carpeta raíz).
