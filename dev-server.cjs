const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const { extname, join } = require('node:path');

// Only what the site itself uses: the files next to index.html, and pictures, music and vendor code.
const siteFile = /^([\w-]+\.(html|css|js)|(audio|images|images\/(tema|istimewa|bingkai|sampul)|vendor)\/[\w-][\w .-]*)$/;
const contentTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.mp3': 'audio/mpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp'
};
const host = '127.0.0.1';
const port = process.env.PORT || 5173;

createServer(async (request, response) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.writeHead(405, { Allow: 'GET, HEAD' }).end();
        return;
    }

    let filename;
    try {
        const pathname = decodeURIComponent(new URL(request.url, `http://${host}`).pathname);
        filename = pathname === '/' ? 'index.html' : pathname.slice(1);
    } catch {
        response.writeHead(400).end('URL tidak valid.');
        return;
    }

    const contentType = contentTypes[extname(filename).toLowerCase()];
    if (!contentType || !siteFile.test(filename)) {
        response.writeHead(404).end('File tidak ditemukan.');
        return;
    }

    try {
        const file = await readFile(join(__dirname, filename));
        response.writeHead(200, {
            'Content-Type': contentType,
            'Content-Length': file.length,
            'Cache-Control': 'no-store'
        }).end(file);
    } catch (error) {
        if (error.code === 'ENOENT') {
            response.writeHead(404).end('File tidak ditemukan.');
            return;
        }
        console.error(error);
        response.writeHead(500).end('File tidak dapat dibaca.');
    }
}).listen(port, host, function () {
    console.log(`Preview undangan tersedia di http://${host}:${this.address().port}/`);
});
