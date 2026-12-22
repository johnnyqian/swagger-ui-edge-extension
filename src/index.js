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
      layout: "StandaloneLayout",
      onComplete: function () {
        SpecSidebar.completeLoad();
      },
      responseInterceptor: function (response) {
        SpecSidebar.handleResponse(response);
        return response;
      }
    });
    SpecSidebar.beginLoad(boot.initialUrl);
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
  SpecSidebar.beginLoad(url);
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
    var url = input.value.trim();
    timer = window.setTimeout(function () {
      if (url) SpecSidebar.beginLoad(url);
      SpecSidebar.noteExploredUrl(url);
    }, 0);
  }
  host.addEventListener("click", function (event) {
    if (event.target.closest(".download-url-button")) note();
  });
  host.addEventListener("submit", function (event) {
    if (event.target.closest(".download-url-wrapper")) note();
  });
}
