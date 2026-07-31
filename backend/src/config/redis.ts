import Redis from 'ioredis';

const getRedisClient = () => {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    console.warn('REDIS_URL not defined, using default localhost');
    return new Redis();
  }
  return new Redis(redisUrl, {
    maxRetriesPerRequest: null,
  });
};

const redis = getRedisClient();

redis.on('connect', () => {
  console.log('Redis connected successfully');
});

redis.on('error', (err) => {
  console.error('Redis connection error:', err);
});

export default redis;
