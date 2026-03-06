// FORÇAR REFRESH COMPLETO DO TOKEN
// Execute no console (F12)

// 1. Limpa tudo e força novo login
localStorage.clear();
sessionStorage.clear();

// 2. Redireciona para login
window.location.href = '/login';
