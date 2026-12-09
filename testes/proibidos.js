// Nomes e notas reais do painel do dono, que nunca podem aparecer no Painel Casa.
const fs = require("fs"), path = require("path");
const GENERICOS = ["Nubank", "Água", "Luz", "Internet", "Aluguel"];
module.exports = function proibidos(){
  const t = fs.readFileSync(path.join(__dirname, "..", "..", "app", "index.html"), "utf8");
  const m = t.match(/<script[^>]*id="state"[^>]*>([\s\S]*?)<\/script>/);
  const s = JSON.parse(m[1]), out = new Set();
  (s.contas || []).forEach(c => { [c.nome, c.nota].forEach(v => { if (v && v.length > 3 && !GENERICOS.includes(v)) out.add(v); }); });
  return [...out];
};
