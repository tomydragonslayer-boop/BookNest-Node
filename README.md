# BookNest Backend

Production-oriented Node.js and Express API for a MERN book sharing and reading platform.

## Requirements

- Node.js 18 or newer
- MongoDB connection string
- Cloudinary account credentials

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a local environment file:

   ```bash
   cp .env.example .env
   ```

3. Fill in the values in `.env`.

4. Start the development server:

   ```bash
   npm run dev
   ```

The API listens on `http://localhost:4999` by default and all application routes use the `/api/v1` prefix.

## Scripts

- `npm start` - run the production server
- `npm run dev` - run the server with Nodemon
- `npm test` - run the Jest test suite
- `npm run test:watch` - run tests in watch mode

## Security Notes

- Keep `.env` out of source control.
- Use strong, different values for `JWT_SECRET` and `JWT_REFRESH_SECRET`.
- Rotate any database credentials that have been shared outside the local environment.
