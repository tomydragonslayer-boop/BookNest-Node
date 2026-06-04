const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

const DEFAULT_TIMEOUT_MS = 10000;

const getRequiredConfig = () => {
  const baseUrl = process.env.GOOGLE_BOOKS_BASE_URL;
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY;

  if (!baseUrl) {
    throw new AppError('GOOGLE_BOOKS_BASE_URL is not configured', 500);
  }

  return {
    baseUrl,
    apiKey
  };
};

const fetchJson = async (url, serviceName) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  logger.info('External API call started', {
    service: serviceName,
    endpoint: url.pathname
  });

  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal
    });

    const data = await response.json();

    if (!response.ok) {
      logger.error('External API call failed', {
        service: serviceName,
        endpoint: url.pathname,
        statusCode: response.status,
        response: data
      });

      throw new AppError('Google Books service is unavailable', 502);
    }

    return data;
  } catch (error) {
    logger.error('External API call failed', {
      service: serviceName,
      endpoint: url.pathname,
      message: error.message,
      stack: error.stack
    });

    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError('Google Books service is unavailable', 502);
  } finally {
    clearTimeout(timeout);
  }
};

const mapGoogleVolume = (volume) => {
  const volumeInfo = volume.volumeInfo || {};
  const imageLinks = volumeInfo.imageLinks || {};

  return {
    externalId: volume.id,
    source: 'google-books',
    title: volumeInfo.title || 'Untitled',
    author: Array.isArray(volumeInfo.authors) ? volumeInfo.authors.join(', ') : 'Unknown author',
    description: volumeInfo.description || '',
    genres: Array.isArray(volumeInfo.categories) ? volumeInfo.categories : [],
    tags: [],
    coverImage: imageLinks.thumbnail || imageLinks.smallThumbnail || null,
    averageRating: volumeInfo.averageRating || 0,
    reviewCount: volumeInfo.ratingsCount || 0,
    externalMetadata: {
      pageCount: volumeInfo.pageCount || null,
      publishedDate: volumeInfo.publishedDate || null,
      language: volumeInfo.language || null,
      previewLink: volumeInfo.previewLink || null,
      infoLink: volumeInfo.infoLink || null
    }
  };
};

const searchBooks = async ({ query, startIndex = 0, maxResults = 10 }) => {
  const { baseUrl, apiKey } = getRequiredConfig();

  // Official docs: https://developers.google.com/books/docs/v1/reference/volumes/list
  const url = new URL(`${baseUrl.replace(/\/$/, '')}/volumes`);
  url.searchParams.set('q', query);
  url.searchParams.set('startIndex', String(startIndex));
  url.searchParams.set('maxResults', String(Math.min(maxResults, 40)));

  if (apiKey) {
    url.searchParams.set('key', apiKey);
  }

  const data = await fetchJson(url, 'google-books');

  return {
    totalItems: data.totalItems || 0,
    items: Array.isArray(data.items) ? data.items.map(mapGoogleVolume) : []
  };
};

const getBookByVolumeId = async (volumeId) => {
  const { baseUrl, apiKey } = getRequiredConfig();

  // Official docs: https://developers.google.com/books/docs/v1/reference/volumes/get
  const url = new URL(`${baseUrl.replace(/\/$/, '')}/volumes/${encodeURIComponent(volumeId)}`);

  if (apiKey) {
    url.searchParams.set('key', apiKey);
  }

  const data = await fetchJson(url, 'google-books');

  return mapGoogleVolume(data);
};

module.exports = {
  searchBooks,
  getBookByVolumeId
};
