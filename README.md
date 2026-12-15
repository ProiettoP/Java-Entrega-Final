-Sistema de Gestión y Ventas

Aplicación web interactiva que simula un punto de venta y gestión de inventario para una vinoteca. Permite operar desde una vista de **Tienda** para realizar ventas con carrito, descuentos y comprobante, y desde un **Panel Administrador** para cargar nuevos vinos o reponer stock.

-Funcionalidades principales

- Tienda (`js/main.js`):
  - Carga del catálogo inicial desde `data/productos.json` mediante `fetch` (`async/await`, `try/catch/finally`).
  - Búsqueda de vinos por nombre y filtrado por cepa.
  - Carrito de compras con ajuste de cantidades, temporizador de reserva de 5 minutos y persistencia en `localStorage`.
  - Cálculo automático de subtotal, IVA (21%), cupón de descuento (`CAVA15` - 15% OFF) y recargo/descuento según método de pago (Efectivo/Transferencia 10% OFF, Débito precio de lista, Crédito 3 cuotas +15%).
  - Generación de comprobante de venta y alertas interactivas con SweetAlert2 y Toastify.
- Panel Administrador (`js/administrador.js`):
  - Alta de nuevas etiquetas en el catálogo.
  - Reposición de stock cuando se ingresa un vino y cepa ya existentes.
  - Visualización en tiempo real del inventario en bodega con precios con y sin IVA.

-Estructura del proyecto

├── index.html
├── README.md
├── css/
│   └── style.css
├── data/
│   └── productos.json
└── js/
    ├── administrador.js
    └── main.js