const axios = require('axios');
const cheerio = require('cheerio');
const sqlite3 = require('sqlite3').verbose();
const { promisify } = require('util');

// --- CONFIGURAÇÃO ---
const DB_FILE = 'mercado.db';
const CONCURRENCY_LIMIT = 5; 

// 🍪 COLE O NOVO COOKIE AQUI
const USER_COOKIES = {
    GIASSI: "VtexWorkspace=master%3A-; VtexRCSessionIdv7=2e570a77-46d4-440e-8bff-a541ad9defc6; VtexRCMacIdv7=9fab10e1-4bb0-4d40-9d4f-d5594ad48cc9; checkout.vtex.com=__ofid=e59e527be85b48b2bd7d8801759aca8b; VtexIdclientAutCookie_giassi=eyJhbGciOiJFUzI1NiIsImtpZCI6IjE0QTZCMUM0RkMyNDJFRUFGOTgyNzIwRUE2M0Q1MjJGNjcyNUM3N0QiLCJ0eXAiOiJqd3QifQ.eyJzdWIiOiJ2aW5pY2l1c2x1bW1lcnR6Z0BnbWFpbC5jb20iLCJhY2NvdW50IjoiZ2lhc3NpIiwiYXVkaWVuY2UiOiJ3ZWJzdG9yZSIsInNlc3MiOiI0NWQ0ZmY3OC05YTViLTRjYTMtYWQ3ZS00MTE1YzhjNDc0MWIiLCJleHAiOjE3Njk3OTA0MjgsInR5cGUiOiJ1c2VyIiwidXNlcklkIjoiYTJjZGQyMTktZTIyNS00OWE4LWEwY2QtYjZiYTkyZjkxNTMyIiwiaWF0IjoxNzY5NzA0MDI4LCJpc1JlcHJlc2VudGF0aXZlIjpmYWxzZSwiaXNzIjoidG9rZW4tZW1pdHRlciIsImp0aSI6IjA1MzM1YmU2LTIwOTYtNGMyNC04NjQ2LTg0YmNlNTEwZTMwOSJ9.SS7VkNkWz0kOp4Em3CQNGi2N3oM5Agu5T5Vf3O3CBqOwDMtZKy_Rk3zA8xtM3bTkywrjejN-2buh23F0nC4u8g; VtexIdclientAutCookie_8dc04b1a-cd10-428b-be26-ea7a0f012757=eyJhbGciOiJFUzI1NiIsImtpZCI6IjE0QTZCMUM0RkMyNDJFRUFGOTgyNzIwRUE2M0Q1MjJGNjcyNUM3N0QiLCJ0eXAiOiJqd3QifQ.eyJzdWIiOiJ2aW5pY2l1c2x1bW1lcnR6Z0BnbWFpbC5jb20iLCJhY2NvdW50IjoiZ2lhc3NpIiwiYXVkaWVuY2UiOiJ3ZWJzdG9yZSIsInNlc3MiOiI0NWQ0ZmY3OC05YTViLTRjYTMtYWQ3ZS00MTE1YzhjNDc0MWIiLCJleHAiOjE3Njk3OTA0MjgsInR5cGUiOiJ1c2VyIiwidXNlcklkIjoiYTJjZGQyMTktZTIyNS00OWE4LWEwY2QtYjZiYTkyZjkxNTMyIiwiaWF0IjoxNzY5NzA0MDI4LCJpc1JlcHJlc2VudGF0aXZlIjpmYWxzZSwiaXNzIjoidG9rZW4tZW1pdHRlciIsImp0aSI6IjA1MzM1YmU2LTIwOTYtNGMyNC04NjQ2LTg0YmNlNTEwZTMwOSJ9.SS7VkNkWz0kOp4Em3CQNGi2N3oM5Agu5T5Vf3O3CBqOwDMtZKy_Rk3zA8xtM3bTkywrjejN-2buh23F0nC4u8g; vtex_segment=eyJjYW1wYWlnbnMiOm51bGwsImNoYW5uZWwiOiIxIiwicHJpY2VUYWJsZXMiOm51bGwsInJlZ2lvbklkIjoidjIuMDU5MDlCNjI1NTcxRDM1RThFMkFCMjdCMjJENEJFNTYiLCJ1dG1fY2FtcGFpZ24iOm51bGwsInV0bV9zb3VyY2UiOm51bGwsInV0bWlfY2FtcGFpZ24iOm51bGwsImN1cnJlbmN5Q29kZSI6IkJSTCIsImN1cnJlbmN5U3ltYm9sIjoiUiQiLCJjb3VudHJ5Q29kZSI6IkJSQSIsImN1bHR1cmVJbmZvIjoicHQtQlIiLCJhZG1pbl9jdWx0dXJlSW5mbyI6InB0LUJSIiwiY2hhbm5lbFByaXZhY3kiOiJwdWJsaWMifQ; vtex_session=eyJhbGciOiJFUzI1NiIsImtpZCI6Ijc3YzYzMjU3LWI1MDQtNDZmOC1iYmNjLTFmZDRmMjY4NDM0MCIsInR5cCI6IkpXVCJ9.eyJhY2NvdW50LmlkIjpbXSwiaWQiOiJjOWYwMDZlZC1jYjE4LTRkOTctOWMzOC02Y2FhNjY1YTJkZmYiLCJ2ZXJzaW9uIjo2LCJzdWIiOiJzZXNzaW9uIiwiYWNjb3VudCI6InNlc3Npb24iLCJleHAiOjE3NzAzOTUyNDIsImlhdCI6MTc2OTcwNDA0MiwianRpIjoiOGZmOWNkOWItMDlhNy00NzE1LWE0YWMtOWUyZjI3Zjk0MzY5IiwiaXNzIjoic2Vzc2lvbi9kYXRhLXNpZ25lciJ9.oQcCnF_FPsyGHKUB0mK_R3fzQipvYthhAGhpUWgGdToboSs0folPyHb2PhzrwxKmKjp0ESLBcDh9Fn7oe2v9lA; _ga_ZLMRBBGLGV=GS2.1.s1769704051$o1$g0$t1769704053$j58$l0$h0; _ga=GA1.3.1850914236.1769704051; _gid=GA1.3.204934117.1769704054; _gat_UA-113381349-3=1; _ga_G9Y62GG9GM=GS2.3.s1769704051$o1$g0$t1769704053$j58$l0$h0", 
    BISTEK: 'VtexWorkspace=master%3A-; _fbp=fb.2.1769704284532.417263756176922599.AQYCAQIB; VtexRCSessionIdv7=8e55e1d5-8e19-45c4-b9af-81866fa4a4ff; VtexRCMacIdv7=aa75abe2-c2ad-4ec5-b17b-48501948df25; _gcl_gs=2.1.k1$i1769704282$u21441960; _tt_enable_cookie=1; _ttp=01KG59GSCXXK0AA0BWQXQES1D8_.tt.2; _pk_ref.1566954.9922=%5B%22%22%2C%22%22%2C1769704286%2C%22https%3A%2F%2Fwww.google.com%2F%22%5D; _pk_ses.1566954.9922=*; blueID=4dc0d92b-2d23-4f9e-86d4-e9a93b841d3c; vtex-search-session=8ed50994638f459ab6db9a86791eedc2; vtex-search-anonymous=2d5654c8be57438ea94595c99b272c10; checkout.vtex.com=__ofid=6eed94b28c11422b925726d306e2c6d3; _ga=GA1.1.1774257470.1769704290; _gcl_aw=GCL.1769704311.EAIaIQobChMImr6smJaxkgMVUUJIAB21HCRBEAAYASAAEgJlDfD_BwE; AdoptVisitorId=OwMwnAJsYgpgtGArBAHPALARjF+AjCAQyPgAYNUoIMA2DAJjIGYg; AdoptConsent=N4Ig7gpgRgzglgFwgSQCIgFwgCYEMAsAZgKwAcAnAEwC0UUADAMzX6mH3W4TnGfeXcAjFADsEUqRAAaEADc48BAHsATsmyYQIwuWwjyhCNR7ZSLQeUG08uavVZ7s+AGz5KTaSAQBjQgGUEFTgAOwBzTGCAVwAbaJklAAcEZGCAFVxQmEwAbRAAKQAvAFkYAA0FAFsANQAtT29cAE1UCrgoVABPVM8/UvoAQQAPUgAJAEUAaWjPAAsCwSUAUT8OmBmAcU8AfXWYPwArKBVCDvQZYMalMEZnVIB1SkEQAF14pIB5SIR0zJzXkG8SmCMAgwWSGiwoTguHeuAACvUgSCwVUICp4EDMM4ZJEEngkNh+ghNO5KM47FZKORUoJnBhGJQMIIRAA6YjERh1AC+QA=; _gcl_au=1.1.472885391.1769704285.349742676.1769704319.1769704340; VtexIdclientAutCookie_bistek=eyJhbGciOiJFUzI1NiIsImtpZCI6IjE0QTZCMUM0RkMyNDJFRUFGOTgyNzIwRUE2M0Q1MjJGNjcyNUM3N0QiLCJ0eXAiOiJqd3QifQ.eyJzdWIiOiJ2aW5pY2l1c2x1bW1lcnR6Z0BnbWFpbC5jb20iLCJhY2NvdW50IjoiYmlzdGVrIiwiYXVkaWVuY2UiOiJ3ZWJzdG9yZSIsInNlc3MiOiJjM2Q5MDA1Ny05Njg1LTRjZmItYWRhNy1lZmY2ZmE4MTY0YWMiLCJleHAiOjE3Njk3OTA4MDksInR5cGUiOiJ1c2VyIiwidXNlcklkIjoiYTJjZGQyMTktZTIyNS00OWE4LWEwY2QtYjZiYTkyZjkxNTMyIiwiaWF0IjoxNzY5NzA0NDA5LCJpc1JlcHJlc2VudGF0aXZlIjpmYWxzZSwiaXNzIjoidG9rZW4tZW1pdHRlciIsImp0aSI6IjljZjRhYzBlLWFmNWUtNGFkMC04OTY2LTg5OTI0ZmFkMmQyZSJ9.iSR2MTEe1EcGPaMGf1n_lusEv5MHFtJMwZ9NDtHu_bP4PiU2Fk4fHaucZcYIRILrvR1XugWaV2_RrNB-3HmF4w; VtexIdclientAutCookie_698b717f-deb6-470a-a38c-7a44021b7446=eyJhbGciOiJFUzI1NiIsImtpZCI6IjE0QTZCMUM0RkMyNDJFRUFGOTgyNzIwRUE2M0Q1MjJGNjcyNUM3N0QiLCJ0eXAiOiJqd3QifQ.eyJzdWIiOiJ2aW5pY2l1c2x1bW1lcnR6Z0BnbWFpbC5jb20iLCJhY2NvdW50IjoiYmlzdGVrIiwiYXVkaWVuY2UiOiJ3ZWJzdG9yZSIsInNlc3MiOiJjM2Q5MDA1Ny05Njg1LTRjZmItYWRhNy1lZmY2ZmE4MTY0YWMiLCJleHAiOjE3Njk3OTA4MDksInR5cGUiOiJ1c2VyIiwidXNlcklkIjoiYTJjZGQyMTktZTIyNS00OWE4LWEwY2QtYjZiYTkyZjkxNTMyIiwiaWF0IjoxNzY5NzA0NDA5LCJpc1JlcHJlc2VudGF0aXZlIjpmYWxzZSwiaXNzIjoidG9rZW4tZW1pdHRlciIsImp0aSI6IjljZjRhYzBlLWFmNWUtNGFkMC04OTY2LTg5OTI0ZmFkMmQyZSJ9.iSR2MTEe1EcGPaMGf1n_lusEv5MHFtJMwZ9NDtHu_bP4PiU2Fk4fHaucZcYIRILrvR1XugWaV2_RrNB-3HmF4w; vtex_session=eyJhbGciOiJFUzI1NiIsImtpZCI6IjM4NmNjNTJkLTA0MTUtNGMwMi05NGY1LTE2YTMwMjU5NWE5ZiIsInR5cCI6IkpXVCJ9.eyJhY2NvdW50LmlkIjpbXSwiaWQiOiIyNzlkZjgxNy1mZDlmLTQ4MzgtYjJlOC03ZDhlYjljMGU0OGYiLCJ2ZXJzaW9uIjo1LCJzdWIiOiJzZXNzaW9uIiwiYWNjb3VudCI6InNlc3Npb24iLCJleHAiOjE3NzAzOTU2MTYsImlhdCI6MTc2OTcwNDQxNiwianRpIjoiODdjNTBiN2YtZDAxNi00NjI3LTk5OTUtOGM4NzNjMzk1ODM4IiwiaXNzIjoic2Vzc2lvbi9kYXRhLXNpZ25lciJ9.eyjGPZM5LUt3D1ofUSxzVzBz9N72PlwTJTwsHrDyjTsNiUbo8_83TXZUWFbiuIx3jBzz6epjSuoHv_nSLDpyZw; vtex_segment=eyJjYW1wYWlnbnMiOm51bGwsImNoYW5uZWwiOiIyIiwicHJpY2VUYWJsZXMiOm51bGwsInJlZ2lvbklkIjoidjIuMUFDQTI5QzYyMkNGN0M5OUVENTkwNDVDNjA3NEI2QzkiLCJ1dG1fY2FtcGFpZ24iOm51bGwsInV0bV9zb3VyY2UiOm51bGwsInV0bWlfY2FtcGFpZ24iOm51bGwsImN1cnJlbmN5Q29kZSI6IkJSTCIsImN1cnJlbmN5U3ltYm9sIjoiUiQiLCJjb3VudHJ5Q29kZSI6IkJSQSIsImN1bHR1cmVJbmZvIjoicHQtQlIiLCJhZG1pbl9jdWx0dXJlSW5mbyI6InB0LUJSIiwiY2hhbm5lbFByaXZhY3kiOiJwcml2YXRlIn0; CheckoutOrderFormOwnership=; _pk_id.1566954.9922=e2379fdd504fbf67.1769704286.1.1769704432.1769704286.; _ga_LE22E2DJJ4=GS2.1.s1769704289$o1$g1$t1769704432$j39$l0$h0; ttcsid=1769704285601::gWBXMZkyQWqGkTYMAp9K.1.1769704433487.0; ttcsid_CRHI93BC77U99SNB22S0=1769704285600::DwmnchxgUnqHUFZO4q5P.1.1769704433489.1'  
};

const STORES = {
    ANGELONI: {
        name: 'Angeloni',
        sitemaps: [
            'https://www.angeloni.com.br/super/sitemap/product-0.xml',
            'https://www.angeloni.com.br/super/sitemap/product-1.xml',
            'https://www.angeloni.com.br/super/sitemap/product-2.xml'
        ],
        selectors: {
            // Tenta pegar o título da tag, se não do H1
            title: ['.vtex-store-components-3-x-productNameContainer', 'h1', 'meta[property="og:title"]'],
            // Tenta pegar preço visual, se não meta tags (mais confiável)
            price: [
                '.vtex-product-price-1-x-sellingPriceValue--product--informations--price--selling', 
                'meta[property="product:price:amount"]', 
                'meta[property="og:price:amount"]'
            ]
        }
    },
    GIASSI: {
        name: 'Giassi',
        sitemaps: [
            'https://www.giassi.com.br/sitemap/product-0.xml',
            'https://www.giassi.com.br/sitemap/product-1.xml'
        ],
        selectors: {
            title: ['.vtex-store-components-3-x-productNameContainer', 'title', 'meta[property="og:title"]'],
            price: [
                '.giassi-apps-custom-0-x-priceUnit', // Seletor Visual
                'meta[property="product:price:amount"]', // Meta tag Google Shopping
                'meta[property="og:price:amount"]'       // Meta tag Facebook
            ]
        }
    },
    BISTEK: {
        name: 'Bistek',
        sitemaps: [
            'https://www.bistek.com.br/sitemap/product-0.xml',
            'https://www.bistek.com.br/sitemap/product-1.xml'
        ],
        selectors: {
            title: ['.vtex-store-components-3-x-productNameContainer', 'meta[property="og:title"]'],
            price: [
                '.vtex-product-price-1-x-sellingPriceValue--pdp',
                'meta[property="product:price:amount"]'
            ]
        }
    }
};

// --- BANCO DE DADOS ---
const db = new sqlite3.Database(DB_FILE);
const dbRun = promisify(db.run.bind(db));
const dbAll = promisify(db.all.bind(db));
const dbGet = promisify(db.get.bind(db));

async function initDB() {
    await dbRun(`
        CREATE TABLE IF NOT EXISTS products (
            url TEXT PRIMARY KEY,
            store TEXT,
            title TEXT,
            price REAL,
            last_checked DATETIME,
            is_scraped BOOLEAN DEFAULT 0
        )
    `);
    console.log('📦 Banco de dados conectado.');
}

function cleanPrice(text) {
    if (!text) return null;
    // Se for meta tag, as vezes vem como "22.90" (ponto), as vezes "22,90"
    // Removemos tudo que não é numero, ponto ou virgula
    let clean = text.toString().trim().replace(/[^\d.,]/g, '');
    
    // Se tiver vírgula, assume formato BR (troca virgula por ponto)
    if (clean.includes(',')) {
        clean = clean.replace(/\./g, '').replace(',', '.'); // Remove ponto de milhar, troca virgula decimal
    }
    
    return parseFloat(clean) || null;
}

// Helper para tentar múltiplos seletores
function extractData($, selectors, attribute = null) {
    if (!Array.isArray(selectors)) selectors = [selectors];

    for (const selector of selectors) {
        let value;
        // Se o seletor for meta tag, pegamos o 'content', senão o texto
        if (selector.startsWith('meta')) {
            value = $(selector).attr('content');
        } else {
            value = $(selector).first().text();
        }

        if (value && value.trim().length > 0) {
            return value.trim();
        }
    }
    return null;
}

// --- ETAPA 1: DISCOVERY ---
async function discoverLinks() {
    const count = await dbGet('SELECT count(*) as c FROM products');
    if (count.c > 0) {
        console.log(`\n⏩ Banco já possui ${count.c} links. Pulando descoberta.`);
        return;
    }

    console.log('\n🗺️  INICIANDO DESCOBERTA DE LINKS...');
    for (const key in STORES) {
        const store = STORES[key];
        console.log(`\n👉 Lendo sitemaps do ${store.name}...`);
        for (const sitemapUrl of store.sitemaps) {
            try {
                const { data } = await axios.get(sitemapUrl);
                const $ = cheerio.load(data, { xmlMode: true });
                const urls = [];
                $('loc').each((i, el) => urls.push($(el).text()));
                console.log(`   ↳ Encontrados ${urls.length} produtos.`);
                await dbRun('BEGIN TRANSACTION');
                for (const url of urls) {
                    await dbRun(`INSERT OR IGNORE INTO products (url, store, is_scraped) VALUES (?, ?, 0)`, [url, store.name]);
                }
                await dbRun('COMMIT');
            } catch (error) {
                console.error(`   ❌ Erro no sitemap: ${error.message}`);
            }
        }
    }
}

// --- ETAPA 2: EXTRACTION ---
async function scrapeProduct(url, storeKey) {
    const config = STORES[storeKey];
    let targetUrl = url;
    
    if (storeKey === 'ANGELONI' && !url.includes('/super/')) {
        targetUrl = url.replace('www.angeloni.com.br/', 'www.angeloni.com.br/super/');
    }

    const headers = { 
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
    };
    if (USER_COOKIES[storeKey]) {
        headers['Cookie'] = USER_COOKIES[storeKey];
    }

    try {
        const { data } = await axios.get(targetUrl, { headers, timeout: 20000 });
        const $ = cheerio.load(data);
        
        // Usa a nova função que tenta vários lugares
        const title = extractData($, config.selectors.title);
        const priceRaw = extractData($, config.selectors.price);
        const price = cleanPrice(priceRaw);

        if (title && price) {
            await dbRun(
                `UPDATE products SET title = ?, price = ?, last_checked = DATETIME('now'), is_scraped = 1 WHERE url = ?`,
                [title, price, url]
            );
            return { status: 'success', title, price };
        } else {
            await dbRun(`UPDATE products SET is_scraped = 1 WHERE url = ?`, [url]);
            return { status: 'empty', msg: `${title ? 'Achou Título' : 'Sem Título'} / ${price ? 'Achou Preço' : 'Sem Preço'}` };
        }

    } catch (error) {
        if (error.response && error.response.status === 404) {
            await dbRun(`UPDATE products SET is_scraped = 1 WHERE url = ?`, [url]);
            return { status: 'error', msg: '404 - Link quebrado' };
        }
        return { status: 'error', msg: error.message };
    }
}

async function processQueue() {
    console.log('\n⛏️  INICIANDO SCRAPING DOS PREÇOS...');
    let hasMore = true;
    let totalProcessed = 0;

    while (hasMore) {
        const pending = await dbAll(`SELECT * FROM products WHERE is_scraped = 0 LIMIT 1000`);
        if (pending.length === 0) {
            hasMore = false;
            console.log('\n✅ Todos os produtos processados!');
            break;
        }

        let activeWorkers = 0;
        let index = 0;

        await new Promise((resolve) => {
            const interval = setInterval(async () => {
                if (index >= pending.length && activeWorkers === 0) {
                    clearInterval(interval);
                    resolve();
                    return;
                }
                if (activeWorkers < CONCURRENCY_LIMIT && index < pending.length) {
                    const product = pending[index++];
                    activeWorkers++;
                    totalProcessed++;
                    const storeKey = Object.keys(STORES).find(k => STORES[k].name === product.store);

                    process.stdout.write(`   [${product.store}] Geral: ${totalProcessed} | Lote: ${index} ... `);
                    scrapeProduct(product.url, storeKey).then((res) => {
                        activeWorkers--;
                        process.stdout.clearLine(); process.stdout.cursorTo(0);
                        if (res.status === 'success') {
                            console.log(`✅ [${product.store}] R$ ${res.price} - ${res.title ? res.title.substring(0, 30) : 'Sem titulo'}...`);
                        } else if (res.status === 'error') {
                            console.log(`❌ [${product.store}] Erro: ${res.msg}`);
                        } else {
                            console.log(`⚠️  [${product.store}] Vazio (${res.msg}) - URL: ${product.url}`);
                        }
                    });
                }
            }, 50);
        });
    }
}

(async () => {
    await initDB();
    await discoverLinks();
    await processQueue();
    console.log('\n🏁 Finalizado!');
})();