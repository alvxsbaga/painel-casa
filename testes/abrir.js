// Carrega o index.html gerado no jsdom, com data fixa e estado opcional.
const fs = require("fs"), path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const RAIZ = path.join(__dirname, "..");
function ler(nome){ return fs.readFileSync(path.join(RAIZ, nome || "index.html"), "utf8"); }
function abrir(op){
  op = op || {};
  const vc = new VirtualConsole(), erros = [];
  vc.on("jsdomError", e => erros.push(e.message));
  vc.on("error", e => erros.push(String(e)));
  const dom = new JSDOM(ler(op.arquivo), {
    runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
    url: op.url || "https://teste.local/",
    beforeParse(w){
      w.scrollTo = () => {}; w.PAINEL_HOJE = op.hoje || "2026-12-09";
      if (op.ua) Object.defineProperty(w.navigator, "userAgent", { value: op.ua });
      if (op.standalone != null) Object.defineProperty(w.navigator, "standalone", { value: op.standalone });
      if (op.estado) w.localStorage.setItem("painelCasa", JSON.stringify(op.estado));
      if (op.antes) op.antes(w);
    }
  });
  const w = dom.window, d = w.document;
  return new Promise(r => setTimeout(() => r({ w, d, erros, dom,
    salvo(){ return JSON.parse(w.localStorage.getItem("painelCasa") || "null"); },
    q(s){ return d.querySelector(s); },
    txt(s){ const e = d.querySelector(s); return e ? e.textContent.replace(/\u00a0/g, " ").trim() : null; },
    async clicar(s){ const e = typeof s === "string" ? d.querySelector(s) : s; if (!e) throw new Error("não achei " + s); e.click(); await espera(); },
    async digitar(s, v){ const e = d.querySelector(s); if (!e) throw new Error("não achei " + s); e.value = v; e.dispatchEvent(new w.Event("input", { bubbles: true })); e.dispatchEvent(new w.Event("change", { bubbles: true })); await espera(); }
  }), 30));
}
function espera(ms){ return new Promise(r => setTimeout(r, ms || 15)); }
module.exports = { abrir, ler, espera, RAIZ };
