using InventoryApi.Models.DTOs;

namespace InventoryApi.Services;

public interface IMovementService
{
    Task<IEnumerable<object>> GetAllMovementsAsync();
    Task<(bool Success, string Message, object? Data)> RegisterMovementAsync(CreateMovementDto dto, int userId);
}