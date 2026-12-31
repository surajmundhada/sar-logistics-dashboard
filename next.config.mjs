export default {
  outputFileTracingIncludes: {"/*": ["./lib/shell.html"]},
  experimental: {cpus: 2},
  async redirects() {
    return [{
      source: '/',
      missing: [{type: 'cookie', key: 'sar'}, {type: 'query', key: 'signin'}],
      destination: '/review.html',
      permanent: false
    }]
  }
}
