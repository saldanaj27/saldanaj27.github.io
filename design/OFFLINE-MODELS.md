# Making models offline for the desk

Everything in the room is built in code from simple shapes (`scene.ts`)
with small pixel textures (`art.ts`). That works for boxes and cylinders,
but organic things (the dogs, the jacket, the bed) hit a ceiling. A model
made by hand in a modeling tool and loaded into the scene will look better.
This note is how to make one that drops in cleanly.

The style is A (see `design/style-samples/`): simple low-poly shapes, detail
painted on small pixel textures, shown with hard pixels.

## Recommended: Blockbench

Free, at blockbench.net, in the browser or as a desktop app. It is made for
exactly this style: boxy shapes with hand-painted pixel textures, and it
exports a file three.js can load.

1. **New project.** Choose **Generic Model** (not a Minecraft format), so
   parts can be rotated at any angle.
2. **Reference.** Add the photo (`public/photos/family-5.jpg` for the dogs)
   as a background or reference image, and match the view to it.
3. **Block out.** About 15 to 30 boxes per dog: body in two or three
   overlapping pieces to make the curl, rump, a curled tail, head, muzzle,
   nose, floppy ears, tucked paws. Tilt and overlap pieces rather than
   adding detail with more boxes.
4. **Paint.** Create a texture and paint right on the model.
   - Keep it small: 32 to 128 pixels per dog.
   - Limited palette, about four shades per coat. Coco: golden tan with
     grizzled gray-brown ears and a red collar. Rambi: cream and curly.
   - Show fur with short strands of a lighter and a darker shade, running
     along the body.
5. **Export.** File, Export, glTF. Save as `.glb` with textures embedded.

## What the file needs

- **Separate, named parts:** `coco`, `rambi`, `bed`. If possible, also
  split each dog's body from its head (the body is scaled for breathing),
  and add a `jersey` part per dog for game day (cardinal with gold hems and
  "80"; it stays hidden until game day).
- **Size:** the bed is about 75 cm across. Model at that scale, or say what
  scale was used.
- **Light:** a few thousand triangles at most, file well under 1 MB.
- **No logos.** No interlocking SC or sportswear marks on the jersey or
  jacket.

Put the file in `design/models/` (or send it over) and the next session adds
a loader (three.js `GLTFLoader`) and swaps it in, with the current
code-built dogs kept as the fallback while it loads.

## Other tools

- **Aseprite** (paid) or **Piskel** (free, in the browser): paint only the
  textures (fur, bed, jacket, city views) and the code wraps them onto the
  current shapes. The quickest win if modeling is too much.
- **MagicaVoxel** (free): for the voxel look (style B in
  `design/style-samples/`), if a single object should ever go that way.
- **Blender** (free): the most control, and the steepest learning curve.
  Only worth it for something Blockbench can't do.

## Same workflow, later

The jacket, shelf items (books, plant, soccer ball, Peru flag or alpaca),
framed things on the wall, and the rug can all be made the same way.
