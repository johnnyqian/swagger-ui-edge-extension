window.onload = function () {
  SpecSidebar.boot({
    root: document.getElementById("spec-sidebar"),
    resizer: document.getElementById("sb-resizer"),
    app: document.getElementById("app"),
    onSelect: function (spec) {
      loadUrl(spec.url);
    }
  }).then(function (boot) {
    window.ui = SwaggerUIBundle({
      url: boot.initialUrl,
      dom_id: "#swagger-ui",
      deepLinking: true,
      presets: [
        SwaggerUIBundle.presets.apis,
        SwaggerUIStandalonePreset
      ],
      plugins: [
        SwaggerUIBundle.plugins.DownloadUrl
      ],
      layout: "StandaloneLayout"
    });
    watchExplore();
  }).catch(function (err) {
    console.error(err);
  });
};

function loadUrl(url) {
  if (!window.ui || !url) return;
  if (window.ui.authActions && window.ui.authActions.restoreAuthorization) {
    window.ui.authActions.restoreAuthorization({ authorized: {} });
  }
  window.ui.specActions.updateUrl(url);
  window.ui.specActions.download(url);
}

function watchExplore() {
  var host = document.getElementById("swagger-ui");
  var timer = 0;
  function note() {
    var input = host.querySelector(".download-url-input");
    if (!input) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(function () {
      SpecSidebar.noteExploredUrl(input.value.trim());
    }, 0);
  }
  host.addEventListener("click", function (event) {
    if (event.target.closest(".download-url-button")) note();
  });
  host.addEventListener("submit", function (event) {
    if (event.target.closest(".download-url-wrapper")) note();
  });
}
