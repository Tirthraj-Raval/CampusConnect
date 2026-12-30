const { test } = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeRichHtml, sanitizeStyledHtml } = require('../utils/htmlSanitize');

test('styled About pages keep <style> blocks and inline CSS', () => {
  const html = sanitizeStyledHtml(
    '<section class="hero"><style>.hero{display:grid;grid-template-columns:repeat(2,1fr)}</style>' +
      '<h1 style="background:linear-gradient(90deg,#10b981,#0ea5e9)">Hi</h1></section>'
  );
  assert.match(html, /<style>\.hero\{display:grid;grid-template-columns:repeat\(2,1fr\)\}<\/style>/);
  assert.match(html, /style="background:linear-gradient\(90deg,#10b981,#0ea5e9\)"/);
});

test('styled About pages still drop scripts, frames, forms and handlers', () => {
  const html = sanitizeStyledHtml(
    '<p onclick="x()">a</p><script>alert(1)</script><iframe src="https://e.com"></iframe>' +
      '<form><input></form><a href="javascript:alert(1)">b</a><img src="x" onerror="y()">'
  );
  assert.doesNotMatch(html, /onclick|onerror|<script|<iframe|<form|<input|javascript:/i);
});

test('CSS can load Google Fonts and https images but nothing else', () => {
  const html = sanitizeStyledHtml(
    '<style>' +
      "@import url('https://fonts.googleapis.com/css2?family=Poppins');" +
      '@import url(https://evil.example/x.css);' +
      '.a{background:url(https://cdn.example/a.png)}' +
      '.b{background:url("javascript:alert(1)")}' +
      '.c{background:url(http://plain.example/a.png)}' +
      '.d{width:expression(alert(1))}' +
      '</style>'
  );
  assert.match(html, /fonts\.googleapis\.com/);
  assert.doesNotMatch(html, /evil\.example|javascript:|plain\.example|expression\(/);
  assert.match(html, /url\(https:\/\/cdn\.example\/a\.png\)/);
});

test('a closing style tag inside CSS cannot break out', () => {
  const html = sanitizeStyledHtml('<style>a{}</style><script>alert(1)</script><style>b{}</style>');
  assert.doesNotMatch(html, /<script/);
});

test('the normal sanitizer still removes <style> for HTML shown in the page', () => {
  assert.equal(sanitizeRichHtml('<style>body{display:none}</style><p>x</p>'), '<p>x</p>');
});

test('Google Fonts imports with several weights stay intact', () => {
  const css = "@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&family=Lato&display=swap');.a{color:red}";
  assert.equal(sanitizeStyledHtml(`<style>${css}</style>`), `<style>${css}</style>`);
});

test('template tokens survive sanitising so they can be filled in later', () => {
  const html = sanitizeStyledHtml('<img src="{{club.logo_url}}" alt=""><a href="{{event.register_url}}">Go</a><h1>{{club.name}}</h1>');
  assert.match(html, /src="\{\{club\.logo_url\}\}"/);
  assert.match(html, /href="\{\{event\.register_url\}\}"/);
  assert.match(html, /<h1>\{\{club\.name\}\}<\/h1>/);
});
