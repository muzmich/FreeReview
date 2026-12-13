// Runs at document_start, before chess.com strips the query string: remember a ?freereview request for this page.
try {
  if (/[?&]freereview\b/.test(location.search)) sessionStorage.setItem('fr:autoopen', location.pathname);
} catch {}
