const request = require('supertest');
const app = require('../app');
const Book = require('../src/models/book.model');
const ReadingProgress = require('../src/models/readingProgress.model');
const User = require('../src/models/user.model');
const { signAccessToken } = require('../src/utils/jwt');

const createUser = async () => {
  const suffix = Math.random().toString(16).slice(2);
  const user = await User.create({
    firstName: 'Reader',
    lastName: 'User',
    email: `reader-${suffix}@example.com`,
    password: 'StrongPass1!'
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
    title: 'Readable Book',
    author: 'Test Author',
    description: 'A book with a readable uploaded file.',
    genres: ['Fiction'],
    fileUrl: 'https://example.com/book.pdf',
    fileType: 'pdf',
    uploadedBy,
    isPublished: true,
    ...overrides
  });
};

describe('Reader API', () => {
  describe('GET /api/v1/reader/books/:bookId', () => {
    it('returns book reader data and default progress', async () => {
      const { user, token } = await createUser();
      const book = await createBook(user._id);

      const response = await request(app)
        .get(`/api/v1/reader/books/${book._id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.book.title).toBe('Readable Book');
      expect(response.body.data.progress.progressPercent).toBe(0);
      expect(response.body.data.progress.currentPage).toBe(1);
    });

    it('rejects unauthenticated reader access', async () => {
      const { user } = await createUser();
      const book = await createBook(user._id);

      const response = await request(app)
        .get(`/api/v1/reader/books/${book._id}`);

      expect(response.statusCode).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('rejects books without readable files', async () => {
      const { user, token } = await createUser();
      const book = await createBook(user._id, {
        fileUrl: null,
        fileType: null
      });

      const response = await request(app)
        .get(`/api/v1/reader/books/${book._id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.statusCode).toBe(409);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PATCH /api/v1/reader/books/:bookId/progress', () => {
    it('creates and updates reading progress', async () => {
      const { user, token } = await createUser();
      const book = await createBook(user._id);

      const response = await request(app)
        .patch(`/api/v1/reader/books/${book._id}/progress`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          progressPercent: 42,
          currentPage: 12,
          location: 'chapter-2'
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.data.progressPercent).toBe(42);
      expect(response.body.data.currentPage).toBe(12);

      const savedProgress = await ReadingProgress.findOne({
        user: user._id,
        book: book._id
      }).lean();

      expect(savedProgress.location).toBe('chapter-2');
    });

    it('validates progress range', async () => {
      const { user, token } = await createUser();
      const book = await createBook(user._id);

      const response = await request(app)
        .patch(`/api/v1/reader/books/${book._id}/progress`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          progressPercent: 120
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });
});
