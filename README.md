# Nosotros

Herbario y archivo digital nocturno: una biblioteca privada para guardar cartas, poemas, retratos, audios e historia juntos en la nube.

## Caracteristicas principales

- **Puerta secreta con cifrado real (AES-256-GCM + PBKDF2)**: tanto `data/vault.json` como las fotos y notas de voz subidas (`media/*.bin`) se cifran en el navegador antes de guardarse en GitHub.
- **Rituales de apertura uno por uno**: sobre sellado interactivo para cartas, aparicion verso a verso para poemas, revelado en cuarto oscuro para retratos y reproductor con ondas en tiempo real para audios.
- **Modo Creador integrado**: crea o edita recuerdos, optimiza y sube fotos, graba notas de voz desde el microfono, personaliza la fecha de inicio del contador y publica directo a GitHub desde el navegador.
- **Paisaje sonoro nocturno**: sonido ambiental generativo activable con Web Audio API (o pista propia cifrada).

## Clave inicial

La clave inicial de prueba es `nosotros`. Puedes cambiarla junto con la pista de entrada en cualquier momento desde **Modo Creador -> Piezas y ajustes**.
