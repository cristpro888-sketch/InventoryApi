using InventoryApi.Data;
using InventoryApi.Models;
using InventoryApi.Models.DTOs;
using Microsoft.EntityFrameworkCore;

namespace InventoryApi.Services;

public class MovementService : IMovementService
{
    private readonly InventoryDbContext _context;

    public MovementService(InventoryDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<object>> GetAllMovementsAsync()
    {
        return await _context.StockMovements
            .Include(m => m.Product)
            .Include(m => m.User)
            .OrderByDescending(m => m.CreatedAt)
            .Select(m => new
            {
                m.Id,
                m.Type,
                m.Quantity,
                m.Reason,
                m.CreatedAt,
                ProductName = m.Product != null ? m.Product.Name : "Producto eliminado",
                Username = m.User != null ? m.User.Username : "Usuario desconocido"
            })
            .ToListAsync();
    }

    public async Task<(bool Success, string Message, object? Data)> RegisterMovementAsync(CreateMovementDto dto, int userId)
    {
        // 1. Buscar el producto en SQL Server
        var product = await _context.Products.FindAsync(dto.ProductId);
        if (product == null)
        {
            return (false, "El producto especificado no existe.", null);
        }

        // 2. Validar reglas de negocio según el tipo de movimiento
        if (dto.Type == "OUT")
        {
            if (product.Stock < dto.Quantity)
            {
                return (false, $"Stock insuficiente. Stock actual: {product.Stock}", null);
            }
            product.Stock -= dto.Quantity;
        }
        else if (dto.Type == "IN")
        {
            product.Stock += dto.Quantity;
        }

        // 3. Crear el registro de auditoría en el Kardex
        var movement = new StockMovement
        {
            ProductId = dto.ProductId,
            UserId = userId,
            Type = dto.Type,
            Quantity = dto.Quantity,
            Reason = dto.Reason,
            CreatedAt = DateTime.UtcNow
        };

        _context.StockMovements.Add(movement);

        // 4. Guardar ambos cambios juntos en una sola transacción SQL
        await _context.SaveChangesAsync();

        return (true, "Movimiento registrado y stock actualizado.", new
        {
            movement.Id,
            movement.Type,
            movement.Quantity,
            movement.Reason,
            NewStock = product.Stock
        });
    }
}