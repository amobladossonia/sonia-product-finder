# SONIA PRODUCT FINDER — Versión 3.4

## Importador Excel y CSV offline
- Importa productos y combos desde archivos `.xlsx` o `.csv`.
- Todo el procesamiento ocurre en el navegador; no requiere conexión a internet ni envía archivos a un servidor.
- Para Excel con varias hojas, aparece una selección de hoja por número y nombre.
- CSV detecta coma, punto y coma o tabulador, admite UTF-8/BOM y Windows-1252.
- Normaliza encabezados: tildes, mayúsculas, espacios y guiones bajos.
- Acepta precios con `S/`, separadores de miles y coma o punto decimal.

## Encabezados de productos
`CODIGO, NOMBRE DEL PRODUCTO, PRECIO REGULAR, TIPO DE OFERTA, PRECIO DE OFERTA, DESCUENTO APLICADO`

El descuento se calcula automáticamente. La columna es opcional al importar.

## Encabezados de combos
`PRODUCTO PRINCIPAL, NOMBRE DEL COMBO, COMPONENTES, PRECIO REGULAR, TIPO DE OFERTA, PRECIO DE OFERTA, DESCUENTO APLICADO`

El producto principal debe existir previamente en la base local del dispositivo. Los combos se identifican por producto principal + nombre del combo.

## Compatibilidad XLSX
El lector integrado utiliza APIs del navegador para leer el contenedor XLSX y sus hojas, sin bibliotecas CDN. Requiere navegador moderno con `DecompressionStream` (Chrome/Edge actuales). CSV sigue disponible como alternativa compatible.

## Publicar
Sube el contenido de esta carpeta a la raíz del repositorio GitHub Pages, reemplazando los archivos anteriores. `sw.js` usa una nueva versión de caché para forzar la descarga de los recursos actualizados.

## Datos y privacidad
Los datos se guardan localmente en IndexedDB de cada dispositivo. Los archivos importados se procesan localmente. Cada dispositivo necesita importar su propia actualización. El PIN de administración es una barrera local básica, no seguridad empresarial.


## Versión 3.3 – importación de combos
- Búsqueda flexible de encabezados, sin depender de mayúsculas, tildes, espacios especiales o signos.
- Detecta la fila de encabezados dentro de las primeras 15 filas.
- Omite filas vacías y reporta filas omitidas o códigos principales no registrados.
- Actualiza el caché del Service Worker para forzar la descarga de esta versión.

## Versión 3.4 – corrección de combos y selector de archivos
- Selector de productos y combos declara explícitamente compatibilidad con `.xlsx` y `.csv`.
- Guardado manual de combos reescrito con nombres de variables consistentes, validación del producto principal y captura visible de errores de IndexedDB.
- Importación de combos reescrita para evitar referencias a variables inexistentes y mantener el detalle de componentes.
- Caché PWA actualizada a `sonia-pwa-v3-4` para evitar que Chrome reutilice el JavaScript anterior.


## Versión 3.7: beneficio adicional

La ficha de producto admite el campo opcional `beneficio_adicional` (por ejemplo, `Regalo sorpresa` o `2 almohadas de obsequio`). Se muestra en los detalles del producto con un distintivo de regalo. La importación de productos reconoce la columna `BENEFICIO ADICIONAL` y alias como `BENEFICIO`, `REGALO SORPRESA` o `BENEFICIO EXTRA`. Si se importa una hoja antigua sin esa columna, se conserva el beneficio que ya tuviera cada producto. La exportación y la plantilla CSV incluyen la nueva columna.


## Versión 3.8 – Rediseño visual Retail

Actualización de presentación visual completa para buscador y administración. Se conservan los identificadores HTML, la lógica de JavaScript, IndexedDB (DB_VERSION 2), la importación Excel/CSV, los combos, beneficios, PIN y funcionamiento PWA/offline. Al publicar, reemplazar los archivos en la raíz del repositorio. No borrar datos del navegador.
