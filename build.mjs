/* src 폴더의 조각을 index.html 하나로 합친다: node build.mjs */
import { readFileSync, writeFileSync } from 'node:fs';
const js = ['1-paper', '2-art', '3-board', '4-cut-save', '5-app'].map(f => readFileSync('src/' + f + '.js', 'utf8')).join('\n');
new Function('return async()=>{' + js.replace(/import\(/g, 'imp(') + '}');
writeFileSync('index.html', readFileSync('src/page.html', 'utf8').replace('/*__FONTS__*/', () => readFileSync('src/fonts.css', 'utf8').trim()).replace('/*__CODE__*/', () => js));
console.log('index.html', Math.round(js.length / 1024) + 'KB');
