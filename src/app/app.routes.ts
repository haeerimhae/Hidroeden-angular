import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', title: 'HidroEden · Lechugas hidropónicas de Satipo', loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent) },
  { path: 'nosotros', title: 'Nosotros · HidroEden', loadComponent: () => import('./pages/about/about.component').then((m) => m.AboutComponent) },
  { path: 'productos', title: 'Productos · HidroEden', loadComponent: () => import('./pages/products/products.component').then((m) => m.ProductsComponent) },
  { path: 'productos/:slug', title: 'Producto · HidroEden', loadComponent: () => import('./pages/product-detail/product-detail.component').then((m) => m.ProductDetailComponent) },
  { path: 'carrito', title: 'Mi carrito · HidroEden', loadComponent: () => import('./pages/cart/cart.component').then((m) => m.CartComponent) },
  { path: 'hacer-pedido', title: 'Hacer pedido · HidroEden', loadComponent: () => import('./pages/checkout/checkout.component').then((m) => m.CheckoutComponent) },
  { path: 'contacto', title: 'Contacto · HidroEden', loadComponent: () => import('./pages/contact/contact.component').then((m) => m.ContactComponent) },
  { path: 'mi-cuenta', title: 'Mi cuenta · HidroEden', loadComponent: () => import('./pages/account/account.component').then((m) => m.AccountComponent) },
  { path: 'legal/:page', title: 'Información · HidroEden', loadComponent: () => import('./pages/legal/legal.component').then((m) => m.LegalComponent) },
  { path: '**', title: 'Página no encontrada · HidroEden', loadComponent: () => import('./pages/not-found/not-found.component').then((m) => m.NotFoundComponent) },
];
