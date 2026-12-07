using System.ComponentModel.DataAnnotations;
using PhoneNumbers;

namespace NamVietDesiccant.API.Validation
{
    public class PhoneNumberAttribute : ValidationAttribute
    {
        private static readonly PhoneNumberUtil PhoneUtil =
            PhoneNumberUtil.GetInstance();

        public PhoneNumberAttribute()
        {
            ErrorMessage = "Số điện thoại không hợp lệ. Vui lòng nhập số điện thoại Việt Nam hoặc quốc tế.";
        }

        protected override ValidationResult? IsValid(
            object? value,
            ValidationContext validationContext)
        {
            if (value == null || string.IsNullOrWhiteSpace(value.ToString()))
            {
                return ValidationResult.Success;
            }

            var phone = value.ToString()!.Trim();

            try
            {
                var region = phone.StartsWith("+")
                    ? null
                    : "VN";

                var parsedNumber = PhoneUtil.Parse(phone, region);

                if (!PhoneUtil.IsValidNumber(parsedNumber))
                {
                    return new ValidationResult(ErrorMessage);
                }

                return ValidationResult.Success;
            }
            catch (NumberParseException)
            {
                return new ValidationResult(ErrorMessage);
            }
        }
    }
}
