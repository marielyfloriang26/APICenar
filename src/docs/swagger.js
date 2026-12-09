// OpenAPI 3.0 specification built with small helpers to keep it compact.
const env = require('../config/env');

const DESC = {
  200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request', 401: 'Unauthorized',
  403: 'Forbidden', 404: 'Not Found', 409: 'Conflict',
};
const S = { type: 'string' };
const ID = { type: 'string', example: '65f1c2a9e4b0a1b2c3d4e5f6' };
const NUM = { type: 'number' };
const BOOL = { type: 'boolean' };
const FILE = { type: 'string', format: 'binary' };
const TIME = { type: 'string', example: '08:00', description: 'HH:mm (24h)' };

const responses = (codes) =>
  Object.fromEntries(
    codes.map((c) => [
      c,
      { description: DESC[c], ...(c >= 400 ? { content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } } : {}) },
    ])
  );
const q = (name, schema = S, description) => ({ name, in: 'query', schema, ...(description && { description }) });
const qReq = (name, schema = S, description) => ({ ...q(name, schema, description), required: true });
const pathParam = (name) => ({ name, in: 'path', required: true, schema: ID });
const listParams = (sortFields, extra = []) => [
  q('page', { type: 'integer', default: 1 }), q('pageSize', { type: 'integer', default: 10, maximum: 100 }),
  q('search'), q('sortBy', { type: 'string', enum: sortFields }), q('sortDirection', { type: 'string', enum: ['asc', 'desc'] }),
  ...extra,
];
const json = (properties, required = Object.keys(properties)) => ({
  required: true, content: { 'application/json': { schema: { type: 'object', required, properties } } },
});
const form = (properties, required = []) => ({
  required: true, content: { 'multipart/form-data': { schema: { type: 'object', required, properties } } },
});

const op = (tag, summary, { description, params = [], body, codes, auth = true }) => ({
  tags: [tag], summary, description,
  ...(auth ? { security: [{ bearerAuth: [] }] } : {}),
  parameters: params, ...(body ? { requestBody: body } : {}), responses: responses(codes),
});
const AUTH = [401, 403];

const addressBody = {
  label: { ...S, example: 'Casa' }, street: { ...S, example: 'Calle 27 #10' }, sector: { ...S, example: 'Mirador Norte' },
  city: { ...S, example: 'Santo Domingo' }, reference: { ...S, example: 'Apt 3B' },
};
const registerUser = {
  firstName: S, lastName: S, userName: S, email: { ...S, format: 'email' },
  password: { ...S, format: 'password' }, confirmPassword: { ...S, format: 'password' }, phone: S, profileImage: FILE,
};
const registerUserRequired = Object.keys(registerUser);
const sortUsers = ['firstName', 'lastName', 'userName', 'email', 'createdAt'];
const isActiveParam = q('isActive', BOOL, 'Filter by status');
const statusParam = q('status', { type: 'string', enum: ['Pending', 'InProgress', 'Completed'] });
const orderSort = ['createdAt', 'total', 'status'];

const paths = {
  // ---------------------------------------------------------------- Auth
  '/api/auth/login': { post: op('Auth', 'Login', {
    auth: false, description: 'Authenticates with username or email. Inactive accounts cannot log in.',
    body: json({ userNameOrEmail: { ...S, example: 'admin' }, password: { ...S, example: 'Admin123!' } }), codes: [200, 400, 401] }) },
  '/api/auth/register-client': { post: op('Auth', 'Register client', {
    auth: false, description: 'Creates an inactive Client and sends an activation email.',
    body: form(registerUser, registerUserRequired), codes: [201, 400, 409] }) },
  '/api/auth/register-delivery': { post: op('Auth', 'Register delivery', {
    auth: false, description: 'Creates an inactive Delivery user (available for future assignments).',
    body: form(registerUser, registerUserRequired), codes: [201, 400, 409] }) },
  '/api/auth/register-commerce': { post: op('Auth', 'Register commerce', {
    auth: false, description: 'Creates an inactive Commerce user with its commerce profile.',
    body: form({
      userName: S, email: { ...S, format: 'email' }, password: { ...S, format: 'password' }, confirmPassword: { ...S, format: 'password' },
      name: S, description: S, phone: S, openingTime: TIME, closingTime: { ...TIME, example: '22:00' }, commerceTypeId: ID, logo: FILE,
    }, ['userName', 'email', 'password', 'confirmPassword', 'name', 'phone', 'openingTime', 'closingTime', 'commerceTypeId', 'logo']),
    codes: [201, 400, 409] }) },
  '/api/auth/confirm-email': { post: op('Auth', 'Confirm email', {
    auth: false, body: json({ token: S }), codes: [200, 400, 404] }) },
  '/api/auth/forgot-password': { post: op('Auth', 'Forgot password', {
    auth: false, body: json({ userNameOrEmail: S }), codes: [200, 400] }) },
  '/api/auth/reset-password': { post: op('Auth', 'Reset password', {
    auth: false, body: json({ token: S, password: { ...S, format: 'password' }, confirmPassword: { ...S, format: 'password' } }), codes: [200, 400] }) },

  // ------------------------------------------------------------- Account
  '/api/account/me': {
    get: op('Account', 'Get authenticated profile', { description: 'Commerce users also get their commerce data; Delivery users get isAvailable.', codes: [200, 401] }),
    patch: op('Account', 'Update authenticated profile', {
      description: 'Client/Delivery: firstName, lastName, phone, profileImage. Commerce: email, phone, openingTime, closingTime, logo.',
      body: { content: { 'multipart/form-data': { schema: { type: 'object', properties: {
        firstName: S, lastName: S, phone: S, profileImage: FILE, email: S, openingTime: TIME, closingTime: TIME, logo: FILE } } } } },
      codes: [200, 400, 401, 403, 409] }),
  },

  // ------------------------------------------------------ Client catalog
  '/api/commerce-types': { get: op('Commerce catalog (Client)', 'Get commerce types', {
    description: 'Active commerce types (name and icon).', params: listParams(['name', 'createdAt']), codes: [200, ...[401, 403]] }) },
  '/api/commerce': { get: op('Commerce catalog (Client)', 'Get commerces by type', {
    description: 'Active commerces filtered by type. Includes isFavorite for the current client.',
    params: [qReq('commerceTypeId', ID), ...listParams(['name', 'createdAt'])], codes: [200, 400, 401, 403] }) },
  '/api/commerce/{commerceId}/catalog': { get: op('Commerce catalog (Client)', 'Get commerce catalog', {
    description: 'Active products of an active commerce grouped by category.', params: [pathParam('commerceId')], codes: [200, 404, 401, 403] }) },

  // -------------------------------------------------------------- Orders
  '/api/orders': { post: op('Orders - Client', 'Create order', {
    description: 'Creates a Pending order. Subtotal = sum(price*quantity), ITBIS uses the current configuration. All products must belong to the same commerce.',
    body: json({ addressId: ID, items: { type: 'array', items: { type: 'object', required: ['productId', 'quantity'], properties: { productId: ID, quantity: { type: 'integer', minimum: 1, example: 2 } } } } }),
    codes: [201, 400, 401, 403, 404] }) },
  '/api/orders/my-orders': { get: op('Orders - Client', 'Get my orders', { params: listParams(orderSort, [statusParam]), codes: [200, 401, 403] }) },
  '/api/orders/my-orders/{id}': { get: op('Orders - Client', 'Get my order detail', { params: [pathParam('id')], codes: [200, 404, 401, 403] }) },
  '/api/orders/commerce': { get: op('Orders - Commerce', 'Get commerce orders', {
    description: 'Newest first by default.', params: listParams(orderSort, [statusParam]), codes: [200, 401, 403] }) },
  '/api/orders/commerce/{id}': { get: op('Orders - Commerce', 'Get commerce order detail', {
    description: 'canAssignDelivery is true when the order is Pending.', params: [pathParam('id')], codes: [200, 404, 401, 403] }) },
  '/api/orders/{id}/assign-delivery': { patch: op('Orders - Commerce', 'Assign delivery automatically', {
    description: 'Takes the first active & available delivery. Order -> InProgress, delivery -> occupied.',
    params: [pathParam('id')], codes: [200, 400, 404, 409, 401, 403] }) },
  '/api/orders/delivery': { get: op('Orders - Delivery', 'Get delivery orders', { params: listParams(orderSort, [statusParam]), codes: [200, 401, 403] }) },
  '/api/orders/delivery/{id}': { get: op('Orders - Delivery', 'Get delivery order detail', {
    description: 'The delivery address is only returned while the order is InProgress.', params: [pathParam('id')], codes: [200, 404, 401, 403] }) },
  '/api/orders/{id}/complete': { patch: op('Orders - Delivery', 'Complete order', {
    description: 'Order -> Completed and the delivery becomes available again.', params: [pathParam('id')], codes: [200, 400, 404, 401, 403] }) },

  // ----------------------------------------------------------- Addresses
  '/api/addresses': {
    get: op('Addresses', 'Get my addresses', { params: listParams(['label', 'city', 'createdAt']), codes: [200, 401, 403] }),
    post: op('Addresses', 'Create address', { body: json(addressBody), codes: [201, 400, 401, 403] }),
  },
  '/api/addresses/{id}': {
    get: op('Addresses', 'Get address by id', { params: [pathParam('id')], codes: [200, 400, 404, 401, 403] }),
    put: op('Addresses', 'Update address', { params: [pathParam('id')], body: json(addressBody), codes: [200, 400, 404, 401, 403] }),
    delete: op('Addresses', 'Delete address', { params: [pathParam('id')], codes: [204, 400, 404, 401, 403] }),
  },

  // ----------------------------------------------------------- Favorites
  '/api/favorites': {
    get: op('Favorites', 'Get my favorites', { params: listParams(['name', 'createdAt']), codes: [200, 401, 403] }),
    post: op('Favorites', 'Add favorite', { body: json({ commerceId: ID }), codes: [201, 400, 404, 409, 401, 403] }),
  },
  '/api/favorites/{commerceId}': { delete: op('Favorites', 'Remove favorite', { params: [pathParam('commerceId')], codes: [204, 400, 404, 401, 403] }) },

  // ---------------------------------------------------------- Categories
  '/api/categories': {
    get: op('Categories', 'Get my categories', { params: listParams(['name', 'createdAt']), codes: [200, 401, 403] }),
    post: op('Categories', 'Create category', { body: json({ name: { ...S, example: 'Pizzas' }, description: { ...S, example: 'Categoría de pizzas' } }), codes: [201, 400, 401, 403] }),
  },
  '/api/categories/{id}': {
    get: op('Categories', 'Get category by id', { params: [pathParam('id')], codes: [200, 400, 404, 401, 403] }),
    put: op('Categories', 'Update category', { params: [pathParam('id')], body: json({ name: S, description: S }), codes: [200, 400, 404, 401, 403] }),
    delete: op('Categories', 'Delete category', {
      description: 'A category with associated products cannot be deleted (400).', params: [pathParam('id')], codes: [204, 400, 404, 401, 403] }),
  },

  // ------------------------------------------------------------ Products
  '/api/products': {
    get: op('Products', 'Get my products', { params: listParams(['name', 'price', 'createdAt'], [q('categoryId', ID)]), codes: [200, 400, 401, 403] }),
    post: op('Products', 'Create product', {
      body: form({ name: S, description: S, price: NUM, categoryId: ID, image: FILE }, ['name', 'description', 'price', 'categoryId', 'image']),
      codes: [201, 400, 401, 403] }),
  },
  '/api/products/{id}': {
    get: op('Products', 'Get product by id', { params: [pathParam('id')], codes: [200, 400, 404, 401, 403] }),
    put: op('Products', 'Update product', {
      params: [pathParam('id')],
      body: form({ name: S, description: S, price: NUM, categoryId: ID, isActive: BOOL, image: FILE }, ['name', 'description', 'price', 'categoryId']),
      codes: [200, 400, 404, 401, 403] }),
    delete: op('Products', 'Delete product', { params: [pathParam('id')], codes: [204, 400, 404, 401, 403] }),
  },

  // --------------------------------------------------------------- Admin
  '/api/admin/dashboard': { get: op('Admin - Dashboard', 'Get dashboard metrics', { codes: [200, 401, 403] }) },
  '/api/admin/users/clients': { get: op('Admin - Users', 'Get clients', { params: listParams(sortUsers, [isActiveParam]), codes: [200, 400, 401, 403] }) },
  '/api/admin/users/deliveries': { get: op('Admin - Users', 'Get deliveries', { params: listParams(sortUsers, [isActiveParam]), codes: [200, 400, 401, 403] }) },
  '/api/admin/users/commerces': { get: op('Admin - Users', 'Get commerces', {
    params: listParams(['name', 'email', 'openingTime', 'closingTime', 'createdAt'], [isActiveParam, q('commerceTypeId', ID)]), codes: [200, 400, 401, 403] }) },
  '/api/admin/users/admins': {
    get: op('Admin - Users', 'Get administrators', { params: listParams(sortUsers, [isActiveParam]), codes: [200, 400, 401, 403] }),
    post: op('Admin - Users', 'Create administrator', {
      description: 'The new administrator starts inactive (activation email) until confirmed or activated by another admin.',
      body: json({ firstName: S, lastName: S, userName: S, email: S, password: S, confirmPassword: S, phone: S }), codes: [201, 400, 409, 401, 403] }),
  },
  '/api/admin/users/admins/{id}': { put: op('Admin - Users', 'Update administrator', {
    description: 'The default admin and the authenticated admin cannot be edited (403).',
    params: [pathParam('id')], body: { content: { 'application/json': { schema: { type: 'object', properties: { firstName: S, lastName: S, userName: S, email: S, phone: S } } } } },
    codes: [200, 400, 404, 409, 401, 403] }) },
  '/api/admin/users/{id}/status': { patch: op('Admin - Users', 'Update user status', {
    description: 'Activates/inactivates a user. Not allowed on yourself or on the default admin.',
    params: [pathParam('id')], body: json({ isActive: BOOL }), codes: [200, 400, 404, 409, 401, 403] }) },

  // ------------------------------------------------------ Configurations
  '/api/configurations': { get: op('Configurations', 'Get configurations', { codes: [200, 401, 403] }) },
  '/api/configurations/{key}': {
    get: op('Configurations', 'Get configuration by key', { params: [{ name: 'key', in: 'path', required: true, schema: { ...S, example: 'ITBIS' } }], codes: [200, 404, 401, 403] }),
    put: op('Configurations', 'Update configuration', {
      params: [{ name: 'key', in: 'path', required: true, schema: { ...S, example: 'ITBIS' } }],
      body: json({ key: { ...S, example: 'ITBIS' }, value: { ...S, example: '18' } }, ['value']), codes: [200, 400, 404, 401, 403] }),
  },

  // ------------------------------------------------------- Commerce types
  '/api/admin/commerce-types': {
    get: op('Admin - Commerce types', 'Get commerce types', { params: listParams(['name', 'createdAt']), codes: [200, 400, 401, 403] }),
    post: op('Admin - Commerce types', 'Create commerce type', { body: form({ name: S, icon: FILE }, ['name', 'icon']), codes: [201, 400, 401, 403] }),
  },
  '/api/admin/commerce-types/{id}': {
    get: op('Admin - Commerce types', 'Get commerce type by id', { params: [pathParam('id')], codes: [200, 400, 404, 401, 403] }),
    put: op('Admin - Commerce types', 'Update commerce type', { params: [pathParam('id')], body: form({ name: S, icon: FILE }), codes: [200, 400, 404, 401, 403] }),
    delete: op('Admin - Commerce types', 'Delete commerce type', {
      description: 'HARD DELETE in cascade: commerces, their users, categories, products, orders and favorites.',
      params: [pathParam('id')], codes: [204, 400, 404, 401, 403] }),
  },
};

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'ApiCenar API',
    version: '1.0.0',
    description: 'RESTful API for a food ordering platform. Roles: Admin, Client, Delivery, Commerce. '
      + 'Use POST /api/auth/login, copy the token and press "Authorize".',
  },
  servers: [{ url: env.appUrl }],
  tags: [...new Set(Object.values(paths).flatMap((p) => Object.values(p).flatMap((o) => o.tags)))].map((name) => ({ name })),
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          message: S,
          errors: { type: 'array', items: { type: 'object', properties: { field: S, message: S } } },
        },
      },
    },
  },
  paths,
};
