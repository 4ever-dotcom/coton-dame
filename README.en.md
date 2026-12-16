![Coton d’Âme](assets/cover.jpg)

# Coton d’Âme

**A little you, stitched from the way they see you.**

[Play online](https://4ever-dotcom.github.io/coton-dame/) · [Offline HTML](https://github.com/4ever-dotcom/coton-dame/releases/latest/download/Coton.html) · [Integration guide](INTEGRATION.md) · [中文](README.md)

A browser-based 3D cotton doll atelier. Dress a doll yourself or let a chat assistant choose an outfit and write a personal note. The Chinese-language demo uses five sample gifts and runs locally without an account or API key.

![Eight outfits](assets/wardrobe.jpg)

## Try it

Open index.html or the standalone release in a WebGL browser. Drag to rotate. The first button cycles between face, outfit and full body. The middle button returns to the front. The last saves a transparent front-facing PNG.

Choose from ten hair colors, eight hairstyles, eight expressions and seven outfits. Customize the hood, palette and embroidery. Changing clothes preserves the original note. Close the viewer and tap the image to reopen it, or choose Noël, Sapin, Minuit, Neige or Miel to start over.

With the doll facing you, pinch the cheeks, lift from the forehead and release, or pull the hat up to remove it. Drag down from the crown to put it back. Hold the chest to reveal a letter, pull it up to read, then tap to tuck it away. The gesture hint doubles as a button. The PNG does not include the note.

![Details](assets/details.jpg)

## Develop

Run `node test.cjs` to check the recipe validator and `node build.cjs` to generate dist/Coton.html with Node.js 18+. No package installation is required. [doll.js](doll.js) builds the geometry locally. [example.js](example.js) shows how a chat app can create a message from a recipe.

## Inspiration

Coton d’Âme grew out of seeing open-source projects where AI companions send little gifts in chat. They made me wonder what a cotton doll would look like if each stitch held a tiny detail remembered from a conversation.

## Credits and license

By [4ever-dotcom](https://github.com/4ever-dotcom) under the [MIT license](LICENSE). The bundled Three.js library retains its [own license](three.LICENSE).
