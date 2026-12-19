// One place that says what the scene loads. The Syno 3D workflow fills this
// from 3d/assets.json; every path here must have an approved manifest entry.
export const scene = {
  title: "{{NAME}}",
  // Loaded at first paint: keep these inside the 5 MB first-load budget.
  hero: {
    model: "/3d/models/hero.glb",
    scale: 1,
    position: [0, 0, 0] as [number, number, number],
    // How a speaking character opens its mouth: a morph target (by name, or the
    // first of jawOpen, mouthOpen, viseme_aa), else the bone matching `jaw`.
    mouth: { morph: null as string | null, jaw: "jaw", axis: "x" as "x" | "y" | "z", maxAngle: 0.3 },
  },
  environment: { hdri: "/3d/hdris/studio.hdr", intensity: 1, background: false },
  // Shown instead of the 3D scene on low-end phones and browsers without WebGL.
  poster: { src: "/3d/poster.webp", alt: "{{NAME}}" },
  // Decoders served locally, so the site does not depend on a third-party CDN.
  decoders: { draco: "/3d/draco/", basis: "/3d/basis/" },
};
