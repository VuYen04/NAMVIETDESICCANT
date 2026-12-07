using System.ComponentModel.DataAnnotations;
using NamVietDesiccant.API.Validation;

namespace NamVietDesiccant.API.DTOs.ContactMessages
{
    public class CreateContactMessageRequest
    {
        [Required(ErrorMessage = "Vui lòng nhập họ và tên.")]
        [StringLength(150)]
        public string FullName { get; set; } = string.Empty;

        [StringLength(200)]
        public string? CompanyName { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập số điện thoại.")]
        [StringLength(20)]
        [PhoneNumber]
        public string Phone { get; set; } = string.Empty;

        [Required(ErrorMessage = "Vui lòng nhập email.")]
        [EmailAddress(ErrorMessage = "Địa chỉ email không hợp lệ.")]
        [StringLength(150)]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Vui lòng nhập tiêu đề.")]
        [StringLength(255)]
        public string Subject { get; set; } = string.Empty;

        [Required(ErrorMessage = "Vui lòng nhập nội dung.")]
        [StringLength(10000, MinimumLength = 10)]
        public string Message { get; set; } = string.Empty;
    }
}
