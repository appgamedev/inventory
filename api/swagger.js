// GET /api/swagger  OpenAPI 2.0 (Swagger) definition.
// Power Apps / Power Automate custom connectors import OpenAPI 2.0 directly:
// Power Apps > Custom connectors > New > Import from URL > <your-site>/api/swagger
import { CATEGORIES, STATUSES, cors } from './_store.js';

export default function handler(req, res) {
  cors(res);
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const item = {
    type: 'object',
    properties: {
      id: { type: 'string', 'x-ms-summary': 'ID' },
      code: { type: 'string', 'x-ms-summary': 'Barcode / QR code' },
      name: { type: 'string', 'x-ms-summary': 'Name' },
      category: { type: 'string', enum: CATEGORIES, 'x-ms-summary': 'Category' },
      quantity: { type: 'integer', 'x-ms-summary': 'Quantity' },
      minQuantity: { type: 'integer', 'x-ms-summary': 'Low-stock threshold' },
      location: { type: 'string', 'x-ms-summary': 'Location' },
      status: { type: 'string', enum: STATUSES, 'x-ms-summary': 'Status' },
      serialNumber: { type: 'string', 'x-ms-summary': 'Serial number' },
      partNumber: { type: 'string', 'x-ms-summary': 'Part number (PNO)' },
      deviceSerial: { type: 'string', 'x-ms-summary': 'Device serial (inside box)' },
      chargeCycles: { type: 'integer', 'x-ms-summary': 'Charge cycles' },
      assignedTo: { type: 'string', 'x-ms-summary': 'Assigned to' },
      notes: { type: 'string', 'x-ms-summary': 'Notes' },
      createdAt: { type: 'string', format: 'date-time', 'x-ms-summary': 'Created' },
      updatedAt: { type: 'string', format: 'date-time', 'x-ms-summary': 'Updated' },
    },
  };
  const itemInput = {
    type: 'object',
    properties: Object.fromEntries(
      Object.entries(item.properties).filter(([k]) => !['id', 'createdAt', 'updatedAt'].includes(k))
    ),
  };
  const idParam = { name: 'id', in: 'path', required: true, type: 'string', 'x-ms-summary': 'Item ID or code' };
  const spec = {
    swagger: '2.0',
    info: { title: 'Drone Inventory', version: '1.0.0', description: 'Drone equipment inventory with barcode scanning' },
    host,
    basePath: '/api',
    schemes: ['https'],
    consumes: ['application/json'],
    produces: ['application/json'],
    securityDefinitions: { api_key: { type: 'apiKey', in: 'header', name: 'x-api-key' } },
    security: [{ api_key: [] }],
    definitions: { Item: item, ItemInput: itemInput },
    paths: {
      '/items': {
        get: {
          operationId: 'ListItems', summary: 'List items',
          parameters: [
            { name: 'q', in: 'query', type: 'string', required: false, 'x-ms-summary': 'Search text' },
            { name: 'category', in: 'query', type: 'string', required: false, enum: CATEGORIES, 'x-ms-summary': 'Category' },
            { name: 'status', in: 'query', type: 'string', required: false, enum: STATUSES, 'x-ms-summary': 'Status' },
            { name: 'lowStock', in: 'query', type: 'boolean', required: false, 'x-ms-summary': 'Only low stock' },
          ],
          responses: { 200: { description: 'OK', schema: { type: 'array', items: { $ref: '#/definitions/Item' } } } },
        },
        post: {
          operationId: 'CreateItem', summary: 'Create item',
          parameters: [{ name: 'body', in: 'body', required: true, schema: { $ref: '#/definitions/ItemInput' } }],
          responses: { 201: { description: 'Created', schema: { $ref: '#/definitions/Item' } } },
        },
      },
      '/items/{id}': {
        get: {
          operationId: 'GetItem', summary: 'Get item by ID, code or serial',
          parameters: [idParam],
          responses: { 200: { description: 'OK', schema: { $ref: '#/definitions/Item' } }, 404: { description: 'Not found' } },
        },
        patch: {
          operationId: 'UpdateItem', summary: 'Update item',
          parameters: [idParam, { name: 'body', in: 'body', required: true, schema: { $ref: '#/definitions/ItemInput' } }],
          responses: { 200: { description: 'OK', schema: { $ref: '#/definitions/Item' } } },
        },
        delete: {
          operationId: 'DeleteItem', summary: 'Delete item',
          parameters: [idParam],
          responses: { 200: { description: 'Deleted' } },
        },
      },
      '/scan': {
        post: {
          operationId: 'Scan', summary: 'Scan a code: look up, check in, check out, set quantity or status',
          parameters: [{
            name: 'body', in: 'body', required: true,
            schema: {
              type: 'object', required: ['code'],
              properties: {
                code: { type: 'string', 'x-ms-summary': 'Scanned code' },
                action: { type: 'string', enum: ['lookup', 'in', 'out', 'set', 'status'], default: 'lookup', 'x-ms-summary': 'Action' },
                quantity: { type: 'integer', default: 1, 'x-ms-summary': 'Quantity' },
                status: { type: 'string', enum: STATUSES, 'x-ms-summary': 'New status' },
                by: { type: 'string', 'x-ms-summary': 'Who' },
                note: { type: 'string', 'x-ms-summary': 'Note' },
              },
            },
          }],
          responses: {
            200: { description: 'OK', schema: { type: 'object', properties: { found: { type: 'boolean' }, item: { $ref: '#/definitions/Item' } } } },
            404: { description: 'Code not found' },
          },
        },
      },
      '/activity': {
        get: {
          operationId: 'ListActivity', summary: 'Recent activity',
          parameters: [
            { name: 'limit', in: 'query', type: 'integer', required: false },
            { name: 'itemId', in: 'query', type: 'string', required: false },
          ],
          responses: {
            200: {
              description: 'OK',
              schema: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' }, at: { type: 'string', format: 'date-time' }, itemId: { type: 'string' },
                    itemName: { type: 'string' }, code: { type: 'string' }, action: { type: 'string' },
                    delta: { type: 'integer' }, quantityAfter: { type: 'integer' }, status: { type: 'string' },
                    by: { type: 'string' }, note: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
  };
  res.setHeader('Content-Type', 'application/json');
  res.status(200).send(JSON.stringify(spec, null, 2));
}
