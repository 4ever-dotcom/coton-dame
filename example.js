// Browser adapter. Load after three.min.js and doll.js.
window.createDollMessage = function (args) {
  const recipe = Cotton.validate(args);
  const canvas = document.createElement("canvas");
  const viewer = Cotton.view(canvas, recipe);
  try {
    return { type: "cotton-doll", recipe, image: canvas.toDataURL("image/png") };
  } finally {
    viewer.dispose();
  }
};
