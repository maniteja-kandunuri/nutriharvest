# Reference Assets

The original prompt mentioned supplied reference images (mixed dehydrated vegetables, dehydrated okra, dried beetroot, dehydrated carrot slices, mixed vegetable flakes, packaged dried fruit products, and NutriHarvest logo).

At build time, `/home/antigravity/upload` was empty, so no external reference image files were present in the workspace. In accordance with the project image guidelines:

- Original AI studio food photography has been generated into `frontend/public/images/` with realistic food textures, natural lighting, clean white/cream backgrounds, accurate natural colours, and zero invented packaging labels, certifications, or claims.
- A refined typographic NutriHarvest brand mark (with a subtle minimalist botanical emblem) is used as the logo until the official logo file is supplied.

When official product photography and the NutriHarvest logo are ready, place them in this folder or upload them directly through `/admin` → Product Management (stored via AWS S3, Cloudinary, or configured media storage).
