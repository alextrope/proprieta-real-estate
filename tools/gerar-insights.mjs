// Gera as páginas de /insights a partir de dados/insights.json.
// Uso: node tools/gerar-insights.mjs           -> grava insights/**
//      node tools/gerar-insights.mjs --previa ARQ -> grava uma prévia em arquivo único
import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://proprietarealestate.com.br';
const CATS = { centro: 'Centro', orla: 'Orla', retrofit: 'Retrofit', incorporacao: 'Incorporação', credito: 'Crédito', oportunidades: 'Oportunidades', legislacao: 'Legislação', tendencias: 'Tendências', fundos: 'Fundos', tributario: 'Tributário' };
const CAMPOS = ['slug', 'titulo', 'fonte', 'data', 'categoria', 'resumo', 'url'];
const PROIBIDO = /[\u2013\u2014]|matéria sem|a matéria não|relevância|implicação|por que importa|carteira da propriet|nossos? clientes?|recados?\b|\bmesa\b/i;
const previa = process.argv[2] === '--previa' ? process.argv[3] : null;

// ---- Trava de segurança: só entram os sete campos públicos ----
export function validar(itens) {
  const erros = [], vistos = new Set();
  for (const n of itens) {
    const id = n.slug || JSON.stringify(n).slice(0, 60);
    for (const k of Object.keys(n)) if (!CAMPOS.includes(k)) erros.push(`${id}: campo não público "${k}"`);
    for (const k of CAMPOS) if (!n[k]) erros.push(`${id}: falta "${k}"`);
    if (!/^[a-z0-9-]+$/.test(n.slug || '')) erros.push(`${id}: slug inválido`);
    if (vistos.has(n.slug)) erros.push(`${id}: slug repetido`);
    vistos.add(n.slug);
    if (!CATS[n.categoria]) erros.push(`${id}: categoria fora da lista`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(n.data || '')) erros.push(`${id}: data inválida`);
    if (!/^https:\/\//.test(n.url || '')) erros.push(`${id}: link inválido`);
    const m = `${n.titulo} ${n.resumo}`.match(PROIBIDO);
    if (m) erros.push(`${id}: texto não permitido "${m[0]}"`);
  }
  return erros;
}

const itens = JSON.parse(fs.readFileSync('dados/insights.json', 'utf8'));
const erros = validar(itens);
if (erros.length) { console.error('Nada foi gerado:\n' + erros.join('\n')); process.exit(1); }
itens.sort((a, b) => b.data.localeCompare(a.data));

const e = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nb = s => e(s).replace(/R\$ /g, () => 'R$&nbsp;');
const dt = (d, o) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', ...o }).format(new Date(d + 'T12:00:00Z'));
const longa = d => dt(d, { day: 'numeric', month: 'long', year: 'numeric' });
const cont = c => itens.filter(n => n.categoria === c).length;
// links: no site, pastas; na prévia, âncoras
const L = previa
  ? { lista: '#lista', cat: c => '#cat-' + c, item: s => '#n-' + s, site: h => SITE + '/' + h, ext: ' target="_blank" rel="noopener"' }
  : { lista: '/insights/', cat: c => `/insights/categoria/${c}/`, item: s => `/insights/${s}/`, site: h => '/' + h, ext: '' };
const logo = previa ? 'data:image/png;base64,' + fs.readFileSync('assets/images/logo-nav.png', 'base64') : '/assets/images/logo-nav.png';

const janelas = (() => { // fachada de janelas, o mesmo motivo do cabeçalho do e-mail
  let s = '', r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 9; y++) for (let x = 0; x < 13; x++) {
    const v = rnd(); if (v < .14 + (13 - x) * .035) continue;
    s += `<rect x="${x * 46 + 2}" y="${y * 46 + 2}" width="33" height="33"${v > .9 ? ' class="on"' : ''}/>`;
  }
  return `<svg class="janelas" viewBox="0 0 600 416" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">${s}</svg>`;
})();

const topo = `<header class="topo"><a href="${L.site('')}"${L.ext}><img src="${logo}" width="400" height="100" alt="Proprietà Real Estate"></a>
<nav aria-label="Principal"><a href="${L.lista}">Insights</a><a href="${L.site('#quem-somos')}"${L.ext}>Quem somos</a><a href="#contato-insights">Contato</a></nav></header>`;

const filtros = atual => `<nav class="filtros" aria-label="Categorias"><a href="${L.lista}"${!atual ? ' aria-current="page"' : ''}>Todas</a>${Object.entries(CATS).filter(([c]) => cont(c)).map(([c, t]) => `<a href="${L.cat(c)}"${c === atual ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;

const cartao = n => `<article class="nota"><p class="meta"><a class="cat" href="${L.cat(n.categoria)}">${CATS[n.categoria]}</a><span>${e(n.fonte)}</span></p>
<h3><a href="${L.item(n.slug)}">${nb(n.titulo)}</a></h3><p>${nb(n.resumo)}</p>
<p class="links"><a href="${L.item(n.slug)}" aria-label="Abrir a página da notícia: ${e(n.titulo)}">Abrir notícia</a><a href="${e(n.url)}" target="_blank" rel="noopener">Matéria original em ${e(n.fonte)}</a></p></article>`;

const porData = lista => [...new Set(lista.map(n => n.data))].map(d => `<section class="dia"><h2><time datetime="${d}"><b>${dt(d, { day: '2-digit' })}</b> ${dt(d, { month: 'long' })}<small>${dt(d, { weekday: 'long' })}</small></time></h2><div>${lista.filter(n => n.data === d).map(cartao).join('')}</div></section>`).join('');

const cta = `<aside class="cta" id="contato-insights"><div><h2>Fale com a Proprietà</h2><p>Comprar, vender, investir ou estruturar um ativo imobiliário? A Proprietà acompanha o mercado todos os dias e transforma notícia em negócio, com segurança.</p></div>
<div class="acoes"><a class="botao" href="https://wa.me/5521996372559" target="_blank" rel="noopener">Falar pelo WhatsApp</a><p><a href="https://www.instagram.com/proprieta.realesate/" target="_blank" rel="noopener">Instagram</a><a href="${L.site('')}"${L.ext}>proprietarealestate.com.br</a></p></div></aside>`;
const rodape = `<footer class="rodape"><p>Curadoria de notícias publicadas por terceiros. Os títulos são dos veículos citados; os resumos são da Proprietà.</p><p>© 2026 Proprietà Real Estate · CRECI CJ 8232-RJ</p></footer>`;

const pLista = c => {
  const l = c ? itens.filter(n => n.categoria === c) : itens;
  return `${topo}<div class="capa">${janelas}<div><h1>${c ? CATS[c] : 'Proprietà Insights'}</h1><p>${c ? 'Proprietà Insights, notícias por categoria' : 'Mercado imobiliário do Rio, curadoria diária'}</p></div></div>${filtros(c)}<main>${porData(l)}</main>${cta}${rodape}`;
};
const pItem = n => {
  const rel = itens.filter(x => x.categoria === n.categoria && x !== n).concat(itens.filter(x => x.categoria !== n.categoria)).slice(0, 3);
  return `${topo}<main class="artigo"><p class="volta"><a href="${L.lista}">Proprietà Insights</a> / <a href="${L.cat(n.categoria)}">${CATS[n.categoria]}</a></p>
<h1>${nb(n.titulo)}</h1><p class="meta"><span>${e(n.fonte)}</span><time datetime="${n.data}">${longa(n.data)}</time></p>
<p class="resumo">${nb(n.resumo)}</p><a class="botao" href="${e(n.url)}" target="_blank" rel="noopener">Ler a matéria completa em ${e(n.fonte)}</a></main>
<section class="mais"><h2>Outras notícias</h2><ul>${rel.map(r => `<li><span>${CATS[r.categoria]}, ${dt(r.data, { day: '2-digit', month: '2-digit' })}</span><a href="${L.item(r.slug)}">${nb(r.titulo)}</a></li>`).join('')}</ul></section>${cta}${rodape}`;
};
// trecho da home: mesma caixa que hoje mostra "Em breve"
export const home = `<ul class="insights-lista">${itens.slice(0, 3).map(n => `<li><a href="${L.item(n.slug)}">${nb(n.titulo)}</a><span>${CATS[n.categoria]} · ${e(n.fonte)} · ${dt(n.data, { day: '2-digit', month: '2-digit' })}</span></li>`).join('')}</ul><a class="insights-todas" href="${L.lista}"><span class="lang-pt">Ver todas as notícias</span><span class="lang-en">See all news (in Portuguese)</span></a>`;

const fontes = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600&display=swap" rel="stylesheet">';
const css = fs.readFileSync('assets/css/insights.css', 'utf8');

if (previa) {
  const v = (id, h, x = '') => `<div class="vista${x}" id="v-${id}" hidden>${h.replace('id="contato-insights"', `id="contato-${id}"`).replace('#contato-insights', '#contato-' + id)}</div>\n`;
  const caixa = `<div class="home-hoje"><h2>Proprietà Insights</h2><p class="legenda">Seção da página inicial, no visual atual do site. A caixa &ldquo;Em breve&rdquo; passa a mostrar as três últimas notícias.</p><div class="caixa"><p class="sobre">Proprietà Insights</p>${home}</div></div>`;
  fs.writeFileSync(previa, `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Prévia Proprietà Insights</title><meta name="claude:search" content="Prévia navegável da seção Proprietà Insights do site da Proprietà Real Estate: lista de notícias por data e por categoria, página de cada notícia e a chamada na página inicial. Visual verde escuro e laranja, com janelas de fachada."><meta name="viewport" content="width=device-width,initial-scale=1">${fontes}<style>${css}
.barra{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;background:#fff;color:#1A3530;padding:8px clamp(16px,4vw,48px);font-size:14px}.barra b{font-weight:600;margin-right:auto}.barra a{padding:10px 0;color:#1A3530}
.home-hoje{background:#232323;color:#f6f3ec;padding:56px 20px 90px;min-height:80vh}.home-hoje>h2{display:none}.legenda{max-width:640px;margin:0 auto 32px;color:#c9c5bc;font-size:15px}.caixa{max-width:640px;margin:0 auto;border:1px solid rgba(201,169,110,.35);border-radius:3px;padding:48px clamp(20px,5vw,48px);text-align:center}.sobre{color:#c9a96e;font-weight:600;margin:0 0 20px}
.insights-lista{list-style:none;padding:0;margin:0 0 28px;text-align:left}.insights-lista li{padding:18px 0;border-bottom:1px solid rgba(201,169,110,.35)}.insights-lista a{font:400 19px/1.35 Georgia,serif;color:#f6f3ec;text-decoration:none;display:block}.insights-lista span{font-size:14px;color:#b5b0a5}.insights-todas{color:#d4b483;display:inline-block;padding:10px 0}
.lang-en{display:none}
</style></head><body><div class="barra"><b>Prévia, nada foi publicado no site</b><a href="#home">Na página inicial</a><a href="#lista">Lista</a><a href="#n-${itens.find(n => n.categoria === 'centro').slug}">Notícia</a></div>
${v('home', caixa)}${v('lista', pLista())}${Object.keys(CATS).filter(cont).map(c => v('cat-' + c, pLista(c))).join('')}${itens.map(n => v('n-' + n.slug, pItem(n))).join('')}
<script>{const abre=()=>{const h=location.hash.slice(1)||'lista';if(h.startsWith('contato-'))return;const a=document.getElementById('v-'+h)||document.getElementById('v-lista');document.querySelectorAll('.vista').forEach(x=>x.hidden=x!==a);const f=a.querySelector('.filtros [aria-current]');if(f)f.parentNode.scrollLeft=f.offsetLeft-60;scrollTo(0,0)};addEventListener('hashchange',abre);abre()}</script></body></html>`);
} else {
  const pag = (rota, titulo, desc, corpo, extra = '') => {
    const f = path.join('insights', rota, 'index.html');
    fs.mkdirSync(path.dirname(f), { recursive: true });
    const u = `${SITE}/insights/${rota ? rota + '/' : ''}`;
    fs.writeFileSync(f, `<!DOCTYPE html>\n<html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${e(titulo)} | Proprietà Insights</title><meta name="description" content="${e(desc)}"><link rel="canonical" href="${u}"><link rel="icon" href="/favicon.ico"><meta property="og:type" content="website"><meta property="og:title" content="${e(titulo)}"><meta property="og:description" content="${e(desc)}"><meta property="og:url" content="${u}"><meta property="og:image" content="${SITE}/assets/images/hero-bg.jpg">${fontes}<link rel="stylesheet" href="/assets/css/insights.css"></head><body>${corpo}</body></html>\n`);
  };
  const h = fs.readFileSync('index.html', 'utf8');
  const marca = /(<!-- INSIGHTS:INICIO[^>]*-->)[\s\S]*?([ \t]*<!-- INSIGHTS:FIM -->)/;
  if (!marca.test(h)) { console.error('Marcadores do Insights não encontrados em index.html'); process.exit(1); }
  fs.writeFileSync('index.html', h.replace(marca, (_, a, b) => a + '\n      ' + home + '\n' + b));
  fs.rmSync('insights', { recursive: true, force: true });
  pag('', 'Mercado imobiliário do Rio', 'Curadoria diária de notícias do mercado imobiliário do Rio de Janeiro.', pLista());
  for (const c of Object.keys(CATS)) if (cont(c)) pag('categoria/' + c, CATS[c], `${CATS[c]}: notícias do mercado imobiliário do Rio.`, pLista(c));
  for (const n of itens) pag(n.slug, n.titulo, n.resumo.slice(0, 155).replace(/\s\S*$/, '') + '…', pItem(n));
}
console.log(`${itens.length} notícias, ${Object.keys(CATS).filter(cont).length} categorias`);
