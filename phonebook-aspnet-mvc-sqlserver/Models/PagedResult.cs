using System;
using System.Collections.Generic;

namespace PhonebookApp.Models
{
    /// <summary>
    /// Container that carries a page of records plus the metadata needed to render
    /// pagination links. Kept generic so it can be reused for other entities.
    /// </summary>
    public class PagedResult<T>
    {
        public IReadOnlyList<T> Items { get; private set; }

        public int TotalCount { get; private set; }

        public int CurrentPage { get; private set; }

        public int PageSize { get; private set; }

        public int TotalPages { get; private set; }

        public string SearchTerm { get; private set; }

        public bool HasPreviousPage
        {
            get { return CurrentPage > 1; }
        }

        public bool HasNextPage
        {
            get { return CurrentPage < TotalPages; }
        }

        public int StartRecord
        {
            get { return TotalCount == 0 ? 0 : ((CurrentPage - 1) * PageSize) + 1; }
        }

        public int EndRecord
        {
            get
            {
                if (TotalCount == 0)
                {
                    return 0;
                }

                int end = CurrentPage * PageSize;
                return end > TotalCount ? TotalCount : end;
            }
        }

        public PagedResult(IReadOnlyList<T> items, int totalCount, int currentPage, int pageSize, string searchTerm)
        {
            if (items == null)
            {
                throw new ArgumentNullException("items");
            }

            Items = items;
            TotalCount = totalCount < 0 ? 0 : totalCount;
            CurrentPage = currentPage < 1 ? 1 : currentPage;
            PageSize = pageSize < 1 ? 10 : pageSize;
            SearchTerm = searchTerm ?? string.Empty;

            TotalPages = (int)Math.Ceiling(TotalCount / (double)PageSize);
            if (TotalPages == 0)
            {
                TotalPages = 1;
            }

            if (CurrentPage > TotalPages)
            {
                CurrentPage = TotalPages;
            }
        }
    }
}
