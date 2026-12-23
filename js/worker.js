// Ayrı bir thread'de çalışır; hesap sürerken sayfa donmaz.
importScripts("../lib/cube.js", "../lib/solve.js");
Cube.initSolver(); // arama tablolarını bir kez hazırlar
postMessage({ hazir: true });
onmessage = e => postMessage({ cozum: Cube.fromString(e.data).solve() });
