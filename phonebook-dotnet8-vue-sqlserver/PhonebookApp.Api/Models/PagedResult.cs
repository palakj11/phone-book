namespace PhonebookApp.Api.Models;

/// <summary>
/// Container holding one page of records together with pagination metadata.
/// Serialized to camelCase JSON (items, totalCount, currentPage, pageSize, totalPages).
/// </summary>
public class PagedResult<T>
{
    public IReadOnlyList<T> Items { get; init; } = Array.Empty<T>();
    public int TotalCount { get; init; }
    public int CurrentPage { get; init; }
    public int PageSize { get; init; }

    // Always at least 1 so the UI can show "Page 1 of 1" even for an empty phonebook.
    public int TotalPages => PageSize <= 0
        ? 0
        : Math.Max(1, (int)Math.Ceiling(TotalCount / (double)PageSize));
}
