jest.mock('../src/middlewares/upload.middleware', () => {
  const actual = jest.requireActual('../src/middlewares/upload.middleware');

  return {
    ...actual,
    uploadBookFileToCloudinary: jest.fn(async () => ({
      url: 'https://res.cloudinary.com/test/raw/upload/book.pdf',
      publicId: 'booknest/books/files/book',
      resourceType: 'raw',
      format: 'pdf',
      bytes: 1024
    })),
    uploadCoverImageToCloudinary: jest.fn(async () => ({
      url: 'https://res.cloudinary.com/test/image/upload/cover.jpg',
      publicId: 'booknest/books/covers/cover',
      resourceType: 'image',
      format: 'jpg',
      bytes: 512
    }))
  };
});

const request = require('supertest');
const app = require('../app');
const Book = require('../src/models/book.model');
const User = require('../src/models/user.model');
const { signAccessToken } = require('../src/utils/jwt');

const createUser = async (overrides = {}) => {
  const suffix = Math.random().toString(16).slice(2);
  const user = await User.create({
    firstName: 'Test',
    lastName: 'User',
    email: `user-${suffix}@example.com`,
    password: 'StrongPass1!',
    ...overrides
  });

  const token = signAccessToken({
    id: user._id.toString(),
    role: user.role
  });

  return {
    user,
    token
  };
};

const createBook = async (uploadedBy, overrides = {}) => {
  return Book.create({
    title: 'Node and Beyond',
    author: 'Leo Martin',
    description: 'A practical backend JavaScript guide.',
    genres: ['Technology'],
    tags: ['node'],
    coverImage: 'https://example.com/cover.jpg',
    fileUrl: 'https://example.com/book.pdf',
    fileType: 'pdf',
    uploadedBy,
    source: 'user-uploaded',
    isPublished: true,
    ...overrides
  });
};

describe('Books API', () => {
  describe('POST /api/v1/books', () => {
    it('creates a book when authenticated', async () => {
      const { token } = await createUser();

      const response = await request(app)
        .post('/api/v1/books')
        .set('Authorization', `Bearer ${token}`)
        .field('title', 'Uploaded Book')
        .field('author', 'Test Author')
        .field('description', 'A complete description for an uploaded book.')
        .field('genres', 'Technology')
        .field('tags', 'backend')
        .attach('bookFile', Buffer.from('%PDF-1.4 test pdf'), {
          filename: 'book.pdf',
          contentType: 'application/pdf'
        });

      expect(response.statusCode).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe('Uploaded Book');
      expect(response.body.data.fileType).toBe('pdf');
      expect(response.body.data.fileUrl).toBeDefined();
    });

    it('rejects unauthenticated book creation', async () => {
      const response = await request(app)
        .post('/api/v1/books')
        .field('title', 'Uploaded Book')
        .field('author', 'Test Author')
        .attach('bookFile', Buffer.from('%PDF-1.4 test pdf'), {
          filename: 'book.pdf',
          contentType: 'application/pdf'
        });

      expect(response.statusCode).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/books', () => {
    it('returns paginated books', async () => {
      const { user } = await createUser();
      await createBook(user._id, { title: 'First Book' });
      await createBook(user._id, { title: 'Second Book' });

      const response = await request(app)
        .get('/api/v1/books?page=1&limit=1');

      expect(response.statusCode).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.pagination.currentPage).toBe(1);
      expect(response.body.pagination.totalItems).toBe(2);
      expect(response.body.pagination.hasNextPage).toBe(true);
    });

    it('searches by title', async () => {
      const { user } = await createUser();
      await createBook(user._id, { title: 'Unique Search Title' });
      await createBook(user._id, { title: 'Different Book' });
      await Book.syncIndexes();

      const response = await request(app)
        .get('/api/v1/books?q=Unique');

      expect(response.statusCode).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].title).toBe('Unique Search Title');
    });

    it('filters by genre', async () => {
      const { user } = await createUser();
      await createBook(user._id, { title: 'Tech Book', genres: ['Technology'] });
      await createBook(user._id, { title: 'Mystery Book', genres: ['Mystery'] });

      const response = await request(app)
        .get('/api/v1/books?genre=Mystery');

      expect(response.statusCode).toBe(200);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].title).toBe('Mystery Book');
    });
  });

  describe('GET /api/v1/books/:id', () => {
    it('returns a found book', async () => {
      const { user } = await createUser();
      const book = await createBook(user._id);

      const response = await request(app)
        .get(`/api/v1/books/${book._id}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.data._id).toBe(book._id.toString());
    });

    it('returns 404 when book is not found', async () => {
      const response = await request(app)
        .get('/api/v1/books/665f1f77bcf86cd799439012');

      expect(response.statusCode).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PATCH /api/v1/books/:id', () => {
    it('allows owner to update a book', async () => {
      const { user, token } = await createUser();
      const book = await createBook(user._id);

      const response = await request(app)
        .patch(`/api/v1/books/${book._id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Updated Title' });

      expect(response.statusCode).toBe(200);
      expect(response.body.data.title).toBe('Updated Title');
    });

    it('rejects non-owner update', async () => {
      const { user: owner } = await createUser();
      const { token: otherToken } = await createUser();
      const book = await createBook(owner._id);

      const response = await request(app)
        .patch(`/api/v1/books/${book._id}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ title: 'Blocked Update' });

      expect(response.statusCode).toBe(403);
    });

    it('allows admin to update a book', async () => {
      const { user: owner } = await createUser();
      const { token: adminToken } = await createUser({ role: 'admin' });
      const book = await createBook(owner._id);

      const response = await request(app)
        .patch(`/api/v1/books/${book._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ title: 'Admin Updated Title' });

      expect(response.statusCode).toBe(200);
      expect(response.body.data.title).toBe('Admin Updated Title');
    });
  });

  describe('DELETE /api/v1/books/:id', () => {
    it('allows owner to delete a book', async () => {
      const { user, token } = await createUser();
      const book = await createBook(user._id);

      const response = await request(app)
        .delete(`/api/v1/books/${book._id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.statusCode).toBe(200);
      expect(await Book.findById(book._id)).toBeNull();
    });

    it('rejects non-owner delete', async () => {
      const { user: owner } = await createUser();
      const { token: otherToken } = await createUser();
      const book = await createBook(owner._id);

      const response = await request(app)
        .delete(`/api/v1/books/${book._id}`)
        .set('Authorization', `Bearer ${otherToken}`);

      expect(response.statusCode).toBe(403);
      expect(await Book.findById(book._id)).not.toBeNull();
    });
  });
});
