# HidroEden · Tienda en Angular

Nueva web para hidroeden.com en Angular 18 (componentes standalone y signals). Lechugas hidropónicas de Satipo, Junín.

## Correr en tu compu

```bash
npm install
npm start
```

Abre http://localhost:4200

## Correr con Docker Desktop

```bash
docker compose up --build
```

Abre http://localhost:8080

## Qué tiene

- Inicio, Productos, detalle de la lechuga, Nosotros, Contacto, Carrito, Hacer pedido, Mi cuenta, Cómo comprar, Términos, Privacidad y página 404.
- Acceder: iniciar sesión, crear cuenta (con bienvenida animada), editar perfil y repetir pedidos.
- Carrito desplegable que se guarda en el navegador, aunque no haya cuenta.
- Pedido por WhatsApp con fecha, hora, comprobante (boleta o factura) y botón para copiar el resumen. El pago es por Yape.
- Lechuga ilustrada en SVG que tiembla al pasar el mouse, burbuja flotante y molinos que giran (se respetan las preferencias de "reducir movimiento").

## Dónde cambiar cosas

- Productos y precios: `src/app/data/products.data.ts`
- Teléfono, ciudad, fundador y preguntas frecuentes: `src/app/data/site.data.ts`
- Colores y tipografías: `src/styles.css`
- Por ahora el carrito, las cuentas y los pedidos se guardan en el navegador (localStorage) hasta conectar una API.
