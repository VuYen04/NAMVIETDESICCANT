using NamVietDesiccant.API.Models;

namespace NamVietDesiccant.API.Services
{
    public static class QuotationResponseMapper
    {
        public static object ToResponse(Quotation quotation)
        {
            return new
            {
                id = quotation.QuotationId.ToString(),
                quotation.RequestCode,
                quotation.CustomerId,
                quotation.CustomerName,
                quotation.CompanyName,
                quotation.PhoneNumber,
                quotation.Email,
                quotation.Address,
                intendedUse = quotation.IntendedUse ?? string.Empty,
                quotation.TechnicalRequirements,
                quotation.AdditionalNotes,
                attachmentName = quotation.AttachmentPath,
                quotation.IsUrgent,
                quotation.AssignedStaffId,
                assignedStaffName = quotation.AssignedStaff,
                assignedStaffPhone = (string?)null,
                items = quotation.Items.Select(item => new
                {
                    id = item.QuotationItemId.ToString(),
                    productId = item.ProductId?.ToString() ?? string.Empty,
                    item.ProductCode,
                    item.ProductName,
                    item.PackagingType,
                    quantity = item.Quantity,
                    unit = item.Unit,
                    targetPrice = item.TargetPrice,
                    note = item.ItemNote
                }),
                quotation.Status,
                statusHistory = quotation.StatusHistories
                    .OrderBy(history => history.ChangedAt)
                    .Select(history => new
                    {
                        history.Status,
                        changedAt = history.ChangedAt,
                        history.Note
                    }),
                quotation.InternalNotes,
                quotation.AdminReplyNote,
                quotation.QuotedTotalAmount,
                quotedAt = quotation.QuotedAt,
                assignedStaff = quotation.AssignedStaff,
                quotation.CreatedAt,
                quotation.UpdatedAt
            };
        }
    }
}
