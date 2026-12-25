async function draw(file: File, size: number) {
  if (!file.type.startsWith("image/") || file.size > 8000000)
    throw Error("Choose an image smaller than 8 MB.");
  const image = await createImageBitmap(file);
  const ratio = Math.min(1, size / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = image.width * ratio;
  canvas.height = image.height * ratio;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return { canvas, ctx };
}
export async function cover(file: File) {
  if (!file.size) return;
  const { canvas } = await draw(file, 640);
  for (const quality of [0.84, 0.65, 0.42, 0.25]) {
    const jpeg = canvas.toDataURL("image/jpeg", quality).split(",")[1];
    if (jpeg.length <= 85000) return jpeg;
  }
  throw Error("Use a smaller cover image.");
}
export async function decode(file: File) {
  const { canvas, ctx } = await draw(file, 1400);
  const { width, height } = canvas;
  const jsQR = (await import("jsqr")).default;
  const qr = jsQR(ctx.getImageData(0, 0, width, height).data, width, height);
  if (!qr) throw Error("No QR found. Try a closer photo or enter the code.");
  return qr.data;
}
