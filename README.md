# SONIA PRODUCT FINDER — Primera versión

## Qué incluye
- Buscador exacto por código.
- Consulta de precio regular, precio de oferta, descuento en soles y porcentaje.
- Base local por dispositivo usando IndexedDB.
- Administración básica con PIN.
- Alta, edición y eliminación de productos.
- Importación y exportación CSV; respaldo JSON.
- Service Worker y manifiesto PWA para instalación/offline.

## Datos de ejemplo
La primera ejecución crea cinco productos de demostración (SON001–SON005). Reemplázalos con la lista real de SONIA.

## Ejecutar y publicar sin instalar programas
1. Crea una cuenta gratuita en GitHub si no tienes una.
2. Crea un repositorio nuevo llamado `sonia-product-finder`.
3. Sube todos los archivos y carpetas de este ZIP conservando su estructura.
4. En GitHub abre Settings → Pages.
5. En Build and deployment elige `Deploy from a branch`, branch `main`, folder `/ (root)` y guarda.
6. Espera a que GitHub Pages publique el sitio. La dirección tendrá la forma `https://TU-USUARIO.github.io/sonia-product-finder/`.
7. Abre esa dirección en Chrome/Android o Safari/iPhone con internet al menos una vez. Luego instala desde el menú del navegador y prueba el modo avión.

## Importación CSV
Usa la plantilla `plantilla_productos_sonia.csv`. Encabezados:
`codigo,nombre,precio_regular,tipo_oferta,precio_oferta`

- `codigo`, `nombre` y `precio_regular` son obligatorios.
- `tipo_oferta` y `precio_oferta` son opcionales.
- Para un producto sin oferta, deja `precio_oferta` vacío.
- El precio de oferta no puede superar el precio regular.
- Si el código ya existe, se actualiza; si no existe, se agrega.

## Actualizar los celulares
Cada celular tiene su propia base de datos local. Para distribuir nuevos precios:
1. En el dispositivo administrador importa el CSV actualizado.
2. Exporta el CSV desde Administración.
3. Comparte ese archivo por el medio que prefieras.
4. En cada celular, abre Administración e importa el archivo.

La app y su base local no necesitan internet para consultar productos. La primera apertura e instalación PWA sí requieren internet.

## Seguridad y alcance de esta versión
Esta es una PWA estática sin servidor ni cuentas centralizadas. El PIN protege de forma básica la pantalla de administración en ese navegador, pero no es seguridad fuerte: una persona con conocimientos técnicos puede saltárselo. No almacena costos, márgenes, datos personales ni información sensible. Para un control de acceso robusto y administración centralizada se necesitaría un backend, autenticación y probablemente costos/operación adicionales.

## Nota de compatibilidad
PWA/offline requiere HTTPS (GitHub Pages lo proporciona) o localhost. En iPhone, abre el enlace en Safari y usa Compartir → Añadir a pantalla de inicio. En Android, Chrome suele ofrecer Instalar aplicación o Añadir a pantalla de inicio.
