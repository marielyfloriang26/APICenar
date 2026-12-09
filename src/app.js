const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const { uploadRoot } = require('./middlewares/upload');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const swaggerSpec = require('./docs/swagger');

const app = express();

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(uploadRoot));

app.get('/', (req, res) => res.redirect('/docs'));
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { swaggerOptions: { persistAuthorization: true } }));

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/account', require('./routes/account.routes'));
app.use('/api/commerce-types', require('./routes/commerceTypeClient.routes'));
app.use('/api/commerce', require('./routes/catalog.routes'));
app.use('/api/orders', require('./routes/orders.routes'));
app.use('/api/addresses', require('./routes/addresses.routes'));
app.use('/api/favorites', require('./routes/favorites.routes'));
app.use('/api/categories', require('./routes/categories.routes'));
app.use('/api/products', require('./routes/products.routes'));
app.use('/api/admin/dashboard', require('./routes/adminDashboard.routes'));
app.use('/api/admin/users', require('./routes/adminUsers.routes'));
app.use('/api/admin/commerce-types', require('./routes/adminCommerceTypes.routes'));
app.use('/api/configurations', require('./routes/configurations.routes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
