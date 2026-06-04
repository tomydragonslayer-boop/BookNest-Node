const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

const DEFAULT_TIMEOUT_MS = 10000;

const getBaseUrl = () => {
  if (!process.env.OPEN_LIBRARY_BASE_URL) {
    throw new AppError('OPEN_LIBRARY_BASE_URL is not configured', 500);
  }

  return process.env.OPEN_LIBRARY_BASE_URL.replace(/\/$/, '');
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

      throw new AppError('Open Library service is unavailable', 502);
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

    throw new AppError('Open Library service is unavailable', 502);
  } finally {
    clearTimeout(timeout);
  }
};

const getCoverUrl = (coverId) => {
  if (!coverId) {
    return null;
  }

  const baseUrl = getBaseUrl();

  return `${baseUrl}/covers/b/id/${coverId}-L.jpg`;
};

const mapSearchResult = (item) => ({
  externalId: item.key,
  source: 'open-library',
  title: item.title || 'Untitled',
  author: Array.isArray(item.author_name) ? item.author_name.join(', ') : 'Unknown author',
  description: '',
  genres: Array.isArray(item.subject) ? item.subject.slice(0, 10) : [],
  tags: Array.isArray(item.subject) ? item.subject.slice(0, 10) : [],
  coverImage: getCoverUrl(item.cover_i),
  averageRating: 0,
  reviewCount: 0,
  externalMetadata: {
    firstPublishYear: item.first_publish_year || null,
    editionCount: item.edition_count || 0,
    language: Array.isArray(item.language) ? item.language.slice(0, 5) : []
  }
});

const normalizeDescription = (description) => {
  if (!description) {
    return '';
  }

  if (typeof description === 'string') {
    return description;
  }

  return description.value || '';
};

const mapWork = (work) => ({
  externalId: work.key,
  source: 'open-library',
  title: work.title || 'Untitled',
  author: 'Unknown author',
  description: normalizeDescription(work.description),
  genres: Array.isArray(work.subjects) ? work.subjects.slice(0, 10) : [],
  tags: Array.isArray(work.subjects) ? work.subjects.slice(0, 10) : [],
  coverImage: Array.isArray(work.covers) ? getCoverUrl(work.covers[0]) : null,
  averageRating: 0,
  reviewCount: 0,
  externalMetadata: {
    firstPublishDate: work.first_publish_date || null,
    latestRevision: work.latest_revision || null
  }
});

const searchBooks = async ({ query, page = 1, limit = 10 }) => {
  const baseUrl = getBaseUrl();

  // Official docs: https://openlibrary.org/dev/docs/api/search
  const url = new URL(`${baseUrl}/search.json`);
  url.searchParams.set('q', query);
  url.searchParams.set('page', String(page));
  url.searchParams.set('limit', String(Math.min(limit, 100)));

  const data = await fetchJson(url, 'open-library');

  return {
    totalItems: data.numFound || 0,
    items: Array.isArray(data.docs) ? data.docs.map(mapSearchResult) : []
  };
};

const getWorkById = async (workId) => {
  const baseUrl = getBaseUrl();
  const normalizedWorkId = workId.startsWith('/works/') ? workId : `/works/${workId}`;

  // Official docs list work JSON resources, for example: https://openlibrary.org/works/OL15626917W.json
  const url = new URL(`${baseUrl}${normalizedWorkId}.json`);
  const data = await fetchJson(url, 'open-library');

  return mapWork(data);
};

module.exports = {
  searchBooks,
  getWorkById
};
