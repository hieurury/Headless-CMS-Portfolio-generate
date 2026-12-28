// Isolated test databases need create/drop privileges. Never grant them to the app user.
module.exports = function dockerUri() {
  const url = new URL(process.env.MONGODB_URI);
  const {
    MONGO_INITDB_ROOT_USERNAME: user,
    MONGO_INITDB_ROOT_PASSWORD: password,
  } = process.env;
  if (
    url.protocol !== 'mongodb:' ||
    url.host !== '127.0.0.1:27018' ||
    !user ||
    !password
  )
    throw new Error(
      'Local Docker MongoDB credentials required for isolated test databases',
    );
  url.username = encodeURIComponent(user);
  url.password = encodeURIComponent(password);
  url.searchParams.set('authSource', 'admin');
  url.pathname = '/admin';
  return url.href;
};
