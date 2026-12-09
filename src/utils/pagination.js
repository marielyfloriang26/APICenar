const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Reads page, pageSize, search, sortBy and sortDirection from the query string
const parseListQuery = (req, { sortable = [], defaultSort = 'createdAt', defaultDirection = 'desc' } = {}) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const pageSize = Math.min(Math.max(parseInt(req.query.pageSize, 10) || 10, 1), 100);
  const sortBy = sortable.includes(req.query.sortBy) ? req.query.sortBy : defaultSort;
  let sortDirection = defaultDirection === 'asc' ? 1 : -1;
  if (req.query.sortDirection === 'asc') sortDirection = 1;
  if (req.query.sortDirection === 'desc') sortDirection = -1;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  return { page, pageSize, skip: (page - 1) * pageSize, sortBy, sortDirection, search };
};

const buildPage = (data, totalItems, { page, pageSize }) => ({
  data,
  page,
  pageSize,
  totalItems,
  totalPages: Math.ceil(totalItems / pageSize),
});

const searchRegex = (search) => new RegExp(escapeRegex(search), 'i');

module.exports = { parseListQuery, buildPage, searchRegex, escapeRegex };
