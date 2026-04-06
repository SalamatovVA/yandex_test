module.exports = function (api) {
  const env = api.env();
  const isProduction = env === 'production';
  return {
    presets: [
      '@babel/preset-env',
      ['@babel/preset-react', { runtime: 'automatic' }],
      '@babel/preset-typescript',
    ],
    plugins: isProduction
      ? [
          require.resolve('./babel-plugins/babel-plugin-memoize'),
          require.resolve('./babel-plugins/babel-plugin-remove-debug'),
        ]
      : [],
  };
};