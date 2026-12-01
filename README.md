# InventoryPro - Sistema de Gestión de Inventario y Kardex

Aplicación Full Stack para la gestión de almacén, control de stock en tiempo real y auditoría transaccional de entradas y salidas (Kardex).

## Arquitectura y Tecnologías

### Backend (.NET 10 / C#)
- **ASP.NET Core Web API** con arquitectura en capas (`Controllers`, `Services`, `Models`, `DTOs`, `Data`).
- **Entity Framework Core (Code-First)** con migraciones y persistencia en **Microsoft SQL Server**.
- **Autenticación y Seguridad:** Tokens **JWT (Bearer)**, hashing de contraseñas con SHA-256, validación de entrada mediante Data Annotations y políticas CORS configuradas.
- **Lógica Transaccional:** Control de movimientos de inventario (`IN` / `OUT`) con validación automática de disponibilidad de stock y auditoría vinculada al usuario autenticado mediante claims del token.

### Frontend (HTML5 / CSS3 / JavaScript ES6)
- Interfaz tipo SaaS con navegación lateral por vistas (`Resumen General`, `Catálogo de Productos`, `Movimientos Kardex`).
- Cálculo dinámico de indicadores (KPIs), alertas de stock crítico, filtrado en tiempo real y notificaciones flotantes.

## Estructura del Proyecto

- `Controllers/`: Endpoints REST (`AuthController`, `ProductsController`, `MovementsController`).
- `Services/`: Lógica de negocio e inyección de dependencias (`AuthService`, `ProductService`, `MovementService`).
- `Models/` & `DTOs/`: Entidades de base de datos y contratos de transferencia de datos.
- `Data/`: Contexto de Entity Framework (`InventoryDbContext`).
- `Migrations/`: Historial de migraciones Code-First de SQL Server.
- `Frontend/`: Cliente web desacoplado (`index.html`, `styles.css`, `app.js`).

## Instrucciones de Ejecución Local

1. Configurar la cadena de conexión en `appsettings.json` (`DefaultConnection`).
2. Aplicar las migraciones en SQL Server:
   ```bash
   dotnet ef database update