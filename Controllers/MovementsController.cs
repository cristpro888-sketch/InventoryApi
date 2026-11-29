using System.Security.Claims;
using InventoryApi.Models.DTOs;
using InventoryApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace InventoryApi.Controllers;
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class MovementsController : ControllerBase
{
    private readonly IMovementService _movementService;

    public MovementsController(IMovementService movementService)
    {
        _movementService = movementService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var movements = await _movementService.GetAllMovementsAsync();
        return Ok(movements);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateMovementDto dto)
    {
        // Extraer el ID del usuario autenticado desde los Claims del Token JWT
        var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
        {
            return Unauthorized(new { message = "Token inválido: no se pudo identificar al usuario." });
        }

        var result = await _movementService.RegisterMovementAsync(dto, userId);

        if (!result.Success)
        {
            return BadRequest(new { message = result.Message });
        }

        return Ok(new
        {
            message = result.Message,
            movement = result.Data
        });
    }
}
