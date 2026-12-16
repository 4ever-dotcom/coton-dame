// Browser adapter. Load after three.min.js and doll.js.
window.createDollMessage = (() => {
  // A dedicated canvas keeps repeated exports from evicting the live viewer's WebGL context.
  let canvas;
  return function (args) {
    const recipe = Cotton.validate(args);
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.addEventListener("webglcontextlost", () => { canvas = undefined; }, { once: true });
    }
    const viewer = Cotton.view(canvas, recipe);
    try {
      return { type: "cotton-doll", recipe, image: canvas.toDataURL("image/png") };
    } finally {
      viewer.dispose();
    }
  };
})();
