const request = require('supertest');
const app = require('../app');
const Book = require('../src/models/book.model');
const Review = require('../src/models/review.model');
const User = require('../src/models/user.model');
const { signAccessToken } = require('../src/utils/jwt');

const createUser = async (overrides = {}) => {
  const suffix = Math.random().toString(16).slice(2);
  const user = await User.create({
    firstName: 'Test',
    lastName: 'User',
    email: `review-user-${suffix}@example.com`,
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
    title: 'Reviewable Book',
    author: 'Review Author',
    description: 'A book created for review endpoint tests.',
    genres: ['Technology'],
    tags: ['reviews'],
    coverImage: 'https://example.com/cover.jpg',
    fileUrl: 'https://example.com/book.pdf',
    fileType: 'pdf',
    uploadedBy,
    source: 'user-uploaded',
    isPublished: true,
    ...overrides
  });
};

describe('Reviews API', () => {
  describe('POST /api/v1/books/:bookId/reviews', () => {
    it('creates a review successfully', async () => {
      const { user: uploader } = await createUser();
      const { token } = await createUser();
      const book = await createBook(uploader._id);

      const response = await request(app)
        .post(`/api/v1/books/${book._id}/reviews`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          rating: 5,
          text: 'Excellent book with useful ideas.'
        });

      expect(response.statusCode).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.rating).toBe(5);
      expect(response.body.data.text).toBe('Excellent book with useful ideas.');
    });

    it('rejects duplicate review for the same book by the same user', async () => {
      const { user: uploader } = await createUser();
      const { token } = await createUser();
      const book = await createBook(uploader._id);

      await request(app)
        .post(`/api/v1/books/${book._id}/reviews`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          rating: 4,
          text: 'First review is accepted.'
        });

      const response = await request(app)
        .post(`/api/v1/books/${book._id}/reviews`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          rating: 5,
          text: 'Second review should be rejected.'
        });

      expect(response.statusCode).toBe(409);
      expect(response.body.success).toBe(false);
    });

    it('allows a user to review their own uploaded book', async () => {
      const { user, token } = await createUser();
      const book = await createBook(user._id);

      const response = await request(app)
        .post(`/api/v1/books/${book._id}/reviews`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          rating: 4,
          text: 'Self-review is allowed by the confirmed requirements.'
        });

      expect(response.statusCode).toBe(201);
      expect(response.body.success).toBe(true);
    });
  });

  describe('PATCH /api/v1/reviews/:id', () => {
    it('allows owner to update a review', async () => {
      const { user: uploader } = await createUser();
      const { user: reviewer, token } = await createUser();
      const book = await createBook(uploader._id);
      const review = await Review.create({
        rating: 3,
        text: 'Initial review text.',
        user: reviewer._id,
        book: book._id
      });

      const response = await request(app)
        .patch(`/api/v1/reviews/${review._id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          rating: 5,
          text: 'Updated review text.'
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.data.rating).toBe(5);
      expect(response.body.data.text).toBe('Updated review text.');
    });

    it('rejects non-owner review update', async () => {
      const { user: uploader } = await createUser();
      const { user: reviewer } = await createUser();
      const { token: otherToken } = await createUser();
      const book = await createBook(uploader._id);
      const review = await Review.create({
        rating: 3,
        text: 'Initial review text.',
        user: reviewer._id,
        book: book._id
      });

      const response = await request(app)
        .patch(`/api/v1/reviews/${review._id}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({
          text: 'Blocked update.'
        });

      expect(response.statusCode).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  describe('DELETE /api/v1/reviews/:id', () => {
    it('allows owner to delete a review', async () => {
      const { user: uploader } = await createUser();
      const { user: reviewer, token } = await createUser();
      const book = await createBook(uploader._id);
      const review = await Review.create({
        rating: 4,
        text: 'Review to delete.',
        user: reviewer._id,
        book: book._id
      });

      const response = await request(app)
        .delete(`/api/v1/reviews/${review._id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.statusCode).toBe(200);
      expect(await Review.findById(review._id)).toBeNull();
    });

    it('allows admin to delete a review', async () => {
      const { user: uploader } = await createUser();
      const { user: reviewer } = await createUser();
      const { token: adminToken } = await createUser({ role: 'admin' });
      const book = await createBook(uploader._id);
      const review = await Review.create({
        rating: 4,
        text: 'Review for admin delete.',
        user: reviewer._id,
        book: book._id
      });

      const response = await request(app)
        .delete(`/api/v1/reviews/${review._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.statusCode).toBe(200);
      expect(await Review.findById(review._id)).toBeNull();
    });
  });

  describe('Average rating recalculation', () => {
    it('recalculates average rating after create and delete', async () => {
      const { user: uploader } = await createUser();
      const { token: firstToken } = await createUser();
      const { token: secondToken } = await createUser();
      const book = await createBook(uploader._id);

      const firstReviewResponse = await request(app)
        .post(`/api/v1/books/${book._id}/reviews`)
        .set('Authorization', `Bearer ${firstToken}`)
        .send({
          rating: 5,
          text: 'Five star review.'
        });

      await request(app)
        .post(`/api/v1/books/${book._id}/reviews`)
        .set('Authorization', `Bearer ${secondToken}`)
        .send({
          rating: 3,
          text: 'Three star review.'
        });

      const bookAfterCreates = await Book.findById(book._id).lean();
      expect(bookAfterCreates.averageRating).toBe(4);
      expect(bookAfterCreates.reviewCount).toBe(2);

      await request(app)
        .delete(`/api/v1/reviews/${firstReviewResponse.body.data._id}`)
        .set('Authorization', `Bearer ${firstToken}`);

      const bookAfterDelete = await Book.findById(book._id).lean();
      expect(bookAfterDelete.averageRating).toBe(3);
      expect(bookAfterDelete.reviewCount).toBe(1);
    });
  });
});
