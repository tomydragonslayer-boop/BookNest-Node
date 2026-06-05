const swaggerJsdoc = require('swagger-jsdoc');

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'BookNest API',
    version: '1.0.0',
    description: 'REST API for a MERN book sharing and reading platform.'
  },
  servers: [
    {
      url: '/api/v1',
      description: 'API v1'
    }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT'
      }
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Validation failed' },
          errors: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                field: { type: 'string', example: 'email' },
                message: { type: 'string', example: 'Email is required' }
              }
            }
          }
        }
      },
      Pagination: {
        type: 'object',
        properties: {
          currentPage: { type: 'integer', example: 1 },
          totalPages: { type: 'integer', example: 5 },
          totalItems: { type: 'integer', example: 50 },
          itemsPerPage: { type: 'integer', example: 10 },
          hasNextPage: { type: 'boolean', example: true },
          hasPrevPage: { type: 'boolean', example: false }
        }
      },
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '665f1f77bcf86cd799439011' },
          firstName: { type: 'string', example: 'Ada' },
          lastName: { type: 'string', example: 'Lovelace' },
          email: { type: 'string', example: 'ada@example.com' },
          role: { type: 'string', enum: ['user', 'admin', 'superadmin'], example: 'user' },
          profileImage: { type: 'string', nullable: true },
          isActive: { type: 'boolean', example: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      Book: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '665f1f77bcf86cd799439012' },
          title: { type: 'string', example: 'Node and Beyond' },
          author: { type: 'string', example: 'Leo Martin' },
          description: { type: 'string' },
          genres: { type: 'array', items: { type: 'string' } },
          tags: { type: 'array', items: { type: 'string' } },
          coverImage: { type: 'string', nullable: true },
          fileUrl: { type: 'string', nullable: true },
          fileType: { type: 'string', enum: ['pdf', 'epub'], nullable: true },
          uploadedBy: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/User' }] },
          averageRating: { type: 'number', example: 4.5 },
          reviewCount: { type: 'integer', example: 12 },
          source: { type: 'string', enum: ['user-uploaded', 'google-books', 'open-library'] },
          externalId: { type: 'string', nullable: true },
          isPublished: { type: 'boolean', example: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      Review: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          rating: { type: 'integer', minimum: 1, maximum: 5 },
          text: { type: 'string' },
          user: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/User' }] },
          book: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      Comment: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          text: { type: 'string' },
          user: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/User' }] },
          book: { type: 'string' },
          parentComment: { type: 'string', nullable: true },
          isDeleted: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      Bookmark: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          user: { type: 'string' },
          book: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/Book' }] },
          createdAt: { type: 'string', format: 'date-time' }
        }
      },
      ReadingList: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string' },
          user: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/User' }] },
          books: { type: 'array', items: { $ref: '#/components/schemas/Book' } },
          isPublic: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        }
      },
      Notification: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          recipient: { type: 'string' },
          type: {
            type: 'string',
            enum: ['new_review', 'new_comment', 'book_approved', 'review_removed', 'role_changed', 'book_removed', 'book_status_changed']
          },
          message: { type: 'string' },
          relatedBook: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/Book' }], nullable: true },
          relatedUser: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/User' }], nullable: true },
          actionPath: { type: 'string', nullable: true },
          isRead: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' }
        }
      }
    }
  }
};

const swaggerSpec = swaggerJsdoc({
  definition: swaggerDefinition,
  apis: ['./src/routes/*.js']
});

module.exports = swaggerSpec;
