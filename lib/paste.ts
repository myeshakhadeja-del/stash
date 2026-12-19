/** Every clipboard image is called "image.png"; give pasted images distinct names. */
export function namePastedFiles(files: File[]): File[] {
  return files.map((file, i) =>
    file.type.startsWith("image/")
      ? new File([file], `screenshot-${Date.now()}-${i + 1}.${file.type.split("/")[1]}`, { type: file.type })
      : file,
  );
}
