#!/usr/bin/env node
/* Serves the app to TV browsers on the local network (for TVs that cannot
 * install apps, e.g. Orsay 2014/2015 models) and proxies RTVC content through
 * plain HTTP so old browsers don't have to deal with modern TLS or CORS.
 *
 *   node serve.js [port]      -> open http://<this-PC-IP>:<port> on the TV
 */
var http = require('http');
var https = require('https');
var fs = require('fs');
var path = require('path');
var os = require('os');

var PORT = +process.argv[2] || 8000;
var ROOT = __dirname;
var UPSTREAM = {
  '/cms/': 'https://cms.rtvcplay.co/',
  '/img/': 'https://rtvcplay-v2.s3-accelerate.amazonaws.com/',
  '/img2/': 'https://rtvcplay-v2.s3.amazonaws.com/',
  '/s3/': 'https://s3.amazonaws.com/',
  '/stream/': 'https://streaming.rtvc.gov.co/'
};
var TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json', '.xml': 'application/xml',
  '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8'
};

function proxy(req, res, target) {
  var headers = { 'User-Agent': 'Mozilla/5.0 RTVCPlayTV', Accept: req.headers.accept || '*/*' };
  if (req.headers.range) headers.Range = req.headers.range;
  var up = https.get(target, { headers: headers }, function (r) {
    if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) {
      r.resume();
      return proxy(req, res, new URL(r.headers.location, target).toString());
    }
    var out = { 'Access-Control-Allow-Origin': '*' };
    ['content-type', 'content-length', 'content-range', 'accept-ranges', 'cache-control'].forEach(function (h) {
      if (r.headers[h]) out[h] = r.headers[h];
    });
    res.writeHead(r.statusCode, out);
    r.pipe(res);
  });
  up.on('error', function (e) { if (!res.headersSent) res.writeHead(502); res.end('proxy error: ' + e.message); });
  req.on('close', function () { up.destroy(); });
}

function serveFile(req, res, urlPath) {
  var rel = decodeURIComponent(urlPath === '/' ? '/index.html' : urlPath);
  var file = path.join(ROOT, path.normalize(rel).replace(/^(\.\.[\/\\])+/, ''));
  if (file.indexOf(ROOT) !== 0 || /[\/\\](dist|node_modules|\.)/.test(file.slice(ROOT.length))) {
    res.writeHead(403); return res.end();
  }
  fs.readFile(file, function (err, data) {
    if (err) { res.writeHead(404); return res.end('not found'); }
    var type = TYPES[path.extname(file)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

http.createServer(function (req, res) {
  var u = req.url;
  for (var prefix in UPSTREAM) {
    if (u.indexOf(prefix) === 0) return proxy(req, res, UPSTREAM[prefix] + u.slice(prefix.length));
  }
  serveFile(req, res, u.split('?')[0]);
}).listen(PORT, '0.0.0.0', function () {
  var ips = [];
  var nets = os.networkInterfaces();
  Object.keys(nets).forEach(function (n) {
    nets[n].forEach(function (a) { if (a.family === 'IPv4' && !a.internal) ips.push(a.address); });
  });
  console.log('RTVC App server running. On the TV browser open:');
  ips.forEach(function (ip) { console.log('   http://' + ip + ':' + PORT); });
  console.log('Ctrl+C to stop.');
});
