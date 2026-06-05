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

## Vercel Deployment

This backend is configured for Vercel with:

- `api/index.js` as the Vercel Node.js Function entrypoint.
- `vercel.json` routing all requests to that function.
- `app.js` exporting the Express app without starting a listener.
- `server.js` reserved for local or traditional Node hosting with `npm start`.

When deploying `Level-3-Project-Backend` as its own Vercel project, set these environment variables in the Vercel dashboard:

- `MONGODB_URI`
- `JWT_SECRET`
- `JWT_REFRESH_SECRET`
- `CLIENT_URL`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- SMTP variables if welcome emails should send in production

After deployment, the API base URL should be:

```text
https://your-backend.vercel.app/api/v1
```

Use that value as the frontend `VITE_API_BASE_URL`.

Vercel Functions have a 4.5 MB request/response payload limit. Small profile images and cover images are fine, but large book PDF/EPUB uploads may fail on Vercel. For production-scale book uploads, prefer direct-to-Cloudinary signed uploads from the frontend or host the backend on a traditional Node platform that supports larger multipart uploads.

## Scripts

- `npm start` - run the production server
- `npm run dev` - run the server with Nodemon
- `npm test` - run the Jest test suite
- `npm run test:watch` - run tests in watch mode

## Security Notes

- Keep `.env` out of source control.
- Use strong, different values for `JWT_SECRET` and `JWT_REFRESH_SECRET`.
- Rotate any database credentials that have been shared outside the local environment.
