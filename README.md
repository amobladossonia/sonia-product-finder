# SONIA PRODUCT FINDER — Versión 2.0

## Qué incluye
- Búsqueda por código del producto principal.
- Ficha del producto con precio regular, oferta y descuento calculado automáticamente.
- Botón VER MÁS que despliega los combos y promociones asociados a ese producto.
- Administración de productos y combos por separado.
- Los combos se relacionan con el código del producto principal y no necesitan código propio.
- Importación/exportación CSV separada para productos y combos.
- Respaldo JSON conjunto de productos y combos.
- IndexedDB local, PIN local básico y PWA/offline.

## Estructura de datos
### Productos
`codigo,nombre_del_producto,precio_regular,tipo_de_oferta,precio_de_oferta,descuento_aplicado`

### Combos
`producto_principal,nombre_del_combo,componentes,precio_regular,tipo_de_oferta,precio_de_oferta,descuento_aplicado`

`descuento_aplicado` es calculado por la app (precio regular menos precio de oferta; si no hay oferta, es cero). La columna se incluye en las plantillas/exportaciones como referencia, pero no se utiliza para calcular ni se requiere al importar.

Un combo queda identificado por la combinación de `producto_principal` + `nombre_del_combo`. Si se importa otro registro con esa misma combinación, se actualiza.

## Migración desde versión 1
La base de datos local conserva la tabla de productos existente y crea una tabla adicional para combos. No se borra la información local anterior. Si la app anterior ya tenía productos guardados, se conservan en el mismo navegador/dispositivo.

## Publicar actualización en GitHub Pages
1. Descomprime el ZIP.
2. En GitHub abre el repositorio `sonia-product-finder`.
3. En Code, entra a la raíz del repositorio (no dentro de `sonia_product_finder`).
4. Add file → Upload files y sube los archivos del interior de esta carpeta, reemplazando los archivos existentes cuando GitHub lo indique.
5. Commit changes. GitHub Pages volverá a publicar la app.
6. Recarga la aplicación. Si ves la versión anterior, cierra y vuelve a abrirla o recarga tras unos minutos; el Service Worker puede conservar recursos anteriores durante un breve periodo.

## Importante sobre los dispositivos
Cada dispositivo mantiene su propia base local. Para compartir actualizaciones entre teléfonos, importa en cada dispositivo el CSV de productos y el CSV de combos. El JSON es un respaldo completo, no un archivo de importación desde la interfaz actual.

## Seguridad
El PIN es una barrera local básica y no ofrece control de acceso empresarial. No almacenes costos, márgenes ni datos confidenciales.
