// Cloudinary converts an image when its file ending changes.
export const toWebp = (url) => url.replace(/\.(jpe?g|png)$/i, ".webp");
