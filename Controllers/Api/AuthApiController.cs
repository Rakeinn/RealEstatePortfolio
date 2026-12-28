using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using RealEstatePortfolio.Models.Entities;
using RealEstatePortfolio.Models.ViewModels;

namespace RealEstatePortfolio.Controllers.Api
{
    [ApiController]
    [Route("api/auth")]
    public class AuthApiController : ControllerBase
    {
        private readonly SignInManager<ApplicationUser> _signInManager;
        private readonly UserManager<ApplicationUser> _userManager;

        public AuthApiController(
            SignInManager<ApplicationUser> signInManager,
            UserManager<ApplicationUser> userManager)
        {
            _signInManager = signInManager;
            _userManager = userManager;
        }

        [HttpGet("me")]
        public async Task<IActionResult> Me()
        {
            if (User.Identity?.IsAuthenticated != true)
            {
                return Ok(new { isAuthenticated = false });
            }

            var user = await _userManager.GetUserAsync(User);
            if (user == null)
            {
                return Ok(new { isAuthenticated = false });
            }

            var roles = await _userManager.GetRolesAsync(user);
            return Ok(new
            {
                isAuthenticated = true,
                email = user.Email,
                fullName = user.FullName,
                roles
            });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginViewModel model)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new { success = false, message = "Please enter email and password." });
            }

            var result = await _signInManager.PasswordSignInAsync(
                model.Email.Trim(),
                model.Password,
                model.RememberMe,
                lockoutOnFailure: true);

            if (result.IsLockedOut)
            {
                return StatusCode(StatusCodes.Status429TooManyRequests, new { success = false, message = "Too many failed login attempts. Please wait 5 minutes and try again." });
            }

            if (!result.Succeeded)
            {
                return Unauthorized(new { success = false, message = "Invalid email or password." });
            }

            var user = await _userManager.FindByEmailAsync(model.Email.Trim());
            var roles = user != null ? await _userManager.GetRolesAsync(user) : new List<string>();

            return Ok(new
            {
                success = true,
                email = user?.Email ?? model.Email,
                fullName = user?.FullName ?? "Administrator",
                roles
            });
        }

        [HttpPost("logout")]
        public async Task<IActionResult> Logout()
        {
            await _signInManager.SignOutAsync();
            return Ok(new { success = true });
        }
    }
}
